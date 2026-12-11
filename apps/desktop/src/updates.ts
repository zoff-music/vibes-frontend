import { invoke } from '@tauri-apps/api/core';
import { check, type Update } from '@tauri-apps/plugin-updater';
import { safeWrapAsync } from '@vibes/shared/wrap';

export interface UpdateState {
  status:
    | 'idle'
    | 'checking'
    | 'available'
    | 'downloading'
    | 'installing'
    | 'error'
    | 'disabled';
  version: string | null;
  progress: number | null;
  message: string;
  notes: string | null;
}

let pending: Update | null = null;
let busy = false;
let state: UpdateState = {
  status: 'idle',
  version: null,
  progress: null,
  message: 'Check for a newer version of Zoff.',
  notes: null,
};
const publish = (patch: Partial<UpdateState>) => {
  state = { ...state, ...patch };
  window.dispatchEvent(new CustomEvent('zoff-update', { detail: state }));
};

export function updateState(): UpdateState {
  return { ...state };
}

/** Checks the signed feed and announces a newer release; nothing is downloaded yet. */
export async function checkUpdate() {
  if (busy || state.status === 'disabled') return;
  busy = true;
  publish({ status: 'checking', message: 'Checking for updates…' });
  const [error, next] = await safeWrapAsync(check({ timeout: 20000 }));
  busy = false;
  if (error) {
    publish({
      status: pending ? 'available' : 'error',
      message: pending
        ? `Zoff ${state.version} is available.`
        : 'Could not check for updates. Zoff will try again later.',
    });
    return;
  }
  if (pending && pending !== next) await safeWrapAsync(pending.close());
  pending = next;
  publish({
    status: next ? 'available' : 'idle',
    version: next?.version ?? null,
    notes: next?.body ?? null,
    progress: null,
    message: next ? `Zoff ${next.version} is available.` : 'You’re up to date.',
  });
}

/**
 * One click: download the signed update, install it and restart Zoff.
 * The updater verifies the signature before anything is installed.
 */
export async function installUpdate() {
  if (busy || !pending) return;
  busy = true;
  publish({
    status: 'downloading',
    progress: null,
    message: `Downloading Zoff ${state.version}…`,
  });
  let received = 0;
  let total = 0;
  const [error] = await safeWrapAsync(
    pending.downloadAndInstall((event) => {
      if (event.event === 'Started') total = event.data.contentLength ?? 0;
      if (event.event === 'Progress') {
        received += event.data.chunkLength;
        publish({
          progress: total
            ? Math.min(100, Math.round((received / total) * 100))
            : null,
        });
      }
      if (event.event === 'Finished')
        publish({
          status: 'installing',
          message: 'Installing and restarting…',
        });
    }),
  );
  if (error) {
    publish({
      status: 'available',
      progress: null,
      message:
        'The update could not be installed. Check your connection and try again.',
    });
    busy = false;
    return;
  }
  publish({ status: 'installing', message: 'Restarting…' });
  // Reopens after this process exits, so the Dock keeps a single Zoff icon.
  const [restartError] = await safeWrapAsync(invoke('relaunch'));
  if (restartError)
    publish({
      status: 'error',
      message: 'Update installed. Quit and reopen Zoff to finish.',
    });
  busy = false;
}

export function startUpdates(enabled: boolean) {
  if (!enabled) {
    publish({
      status: 'disabled',
      message: 'Updates are available in signed release builds.',
    });
    return;
  }
  // One poller in the main window; never created by room navigation or modals.
  const startup = window.setTimeout(() => void checkUpdate(), 15000);
  const interval = window.setInterval(() => void checkUpdate(), 60 * 60 * 1000);
  window.addEventListener(
    'pagehide',
    () => {
      clearTimeout(startup);
      clearInterval(interval);
    },
    { once: true },
  );
}
