import { relaunch } from '@tauri-apps/plugin-process';
import { check, type Update } from '@tauri-apps/plugin-updater';
import { safeWrapAsync } from '@vibes/shared/wrap';

export interface UpdateState {
  status:
    | 'idle'
    | 'checking'
    | 'available'
    | 'downloading'
    | 'ready'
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

export async function checkUpdate() {
  if (busy || state.status === 'ready' || state.status === 'disabled') return;
  busy = true;
  publish({ status: 'checking', message: 'Checking for updates…' });
  const [error, next] = await safeWrapAsync(check({ timeout: 20000 }));
  if (error) {
    publish({
      status: 'error',
      message: 'Could not check for updates. Please try again.',
    });
  } else {
    if (pending) await safeWrapAsync(pending.close());
    pending = next;
    publish({
      status: next ? 'available' : 'idle',
      version: next?.version ?? null,
      notes: next?.body ?? null,
      message: next
        ? `Zoff ${next.version} is available.`
        : 'You’re up to date.',
    });
  }
  busy = false;
}

export async function downloadUpdate() {
  if (busy || !pending || state.status === 'ready') return;
  busy = true;
  publish({
    status: 'downloading',
    progress: null,
    message: 'Downloading update…',
  });
  let received = 0;
  let total = 0;
  const [error] = await safeWrapAsync(
    pending.download((event) => {
      if (event.event === 'Started') total = event.data.contentLength ?? 0;
      if (event.event === 'Progress') {
        received += event.data.chunkLength;
        publish({
          progress: total
            ? Math.min(100, Math.round((received / total) * 100))
            : null,
        });
      }
    }),
  );
  publish({
    status: error ? 'error' : 'ready',
    progress: error ? null : 100,
    message: error
      ? 'Download failed. Try again when you’re online.'
      : 'Ready to install. Restart when you’re finished listening.',
  });
  busy = false;
}

export async function installUpdate() {
  if (busy || !pending || state.status !== 'ready') return;
  busy = true;
  publish({ status: 'installing', message: 'Installing and restarting…' });
  const [error] = await safeWrapAsync(pending.install());
  if (error) {
    publish({
      status: 'ready',
      message: 'Could not install the update. Try restarting to install again.',
    });
    busy = false;
    return;
  }
  const [restartError] = await safeWrapAsync(relaunch());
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
