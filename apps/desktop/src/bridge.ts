/** This version's CHANGELOG.md notes, embedded at build time. */
declare const __ZOFF_RELEASE_NOTES__: string;

import { Channel, invoke } from '@tauri-apps/api/core';
import type {
  DesktopLauncherReply,
  DesktopLauncherRequest,
} from '@vibes/models';
import { safeWrapAsync } from '@vibes/shared/wrap';
import { version } from '../src-tauri/tauri.conf.json';
import { externalLink } from './links';
import { windowActivity } from './windowActivity';

type WindowAction =
  | 'drag'
  | 'toggle-maximize'
  | 'minimize'
  | 'close'
  | 'enter-cinema'
  | 'exit-cinema'
  | 'is-maximized';

function windowAction(
  action: 'enter-cinema' | 'is-maximized',
): Promise<boolean>;
function windowAction(action: WindowAction): Promise<void>;
function windowAction(action: WindowAction) {
  return invoke('window_action', { action });
}

// The native menu stays attached for accelerators and the Zoff button.
function windowsTitleBar() {
  let installed: Promise<void> | null = null;
  const install = () => (installed ??= invoke<void>('install_title_bar'));
  return Object.freeze({
    install,
    popup: async (at: { x: number; y: number }) => {
      await install();
      await invoke('popup_app_menu', at);
    },
    minimize: () => windowAction('minimize'),
    isMaximized: () => windowAction('is-maximized'),
    toggleMaximize: () => windowAction('toggle-maximize'),
    close: () => windowAction('close'),
  });
}

const isDragTarget = (target: EventTarget | null) =>
  target instanceof Element &&
  Boolean(target.closest('.desktop-drag')) &&
  !target.closest('a,button,form,input,label,nav,[role="menu"]');

const openExternal = (url: URL) =>
  void safeWrapAsync(invoke('open_external', { url: url.href }));

// Keep one native channel per document. Room changes only replace the handler.
function launcherRequests() {
  type Handler = (
    request: DesktopLauncherRequest,
  ) => Promise<DesktopLauncherReply>;
  let handle: Handler | null = null;
  const channel = new Channel<DesktopLauncherRequest>();
  channel.onmessage = async (request) => {
    const [, reply] = await safeWrapAsync(
      handle?.(request) ??
        Promise.resolve({ error: 'Join a room in Zoff first.' }),
    );
    await safeWrapAsync(
      invoke('launcher_reply', {
        id: request.id,
        reply: reply ?? { error: 'Zoff could not complete that action.' },
      }),
    );
  };
  void safeWrapAsync(invoke('launcher_connect', { channel }));
  return (listener: Handler) => {
    handle = listener;
    return () => {
      if (handle === listener) handle = null;
    };
  };
}

// WebKit only opens a window for a click it can still trace to the user, so
// links opened after a native menu or an await did nothing, and plain clicks
// on a provider link could load the provider inside Zoff. The browser opens
// every outside link instead, whichever way the page follows it.
function openLinksInBrowser() {
  window.addEventListener(
    'click',
    (event) => {
      if (event.button !== 0) return;
      const anchor =
        event.target instanceof Element
          ? event.target.closest('a[href]')
          : null;
      if (
        !(anchor instanceof HTMLAnchorElement) ||
        anchor.hasAttribute('download')
      ) {
        return;
      }
      const url = externalLink(anchor.href, location.href);
      if (!url) return;
      event.preventDefault();
      openExternal(url);
    },
    true,
  );
  const open = window.open.bind(window);
  window.open = (href, target, features) => {
    const url = externalLink(href, location.href);
    if (!url) return open(href, target, features);
    openExternal(url);
    return null;
  };
}

// Cinema mode fills the screen; it leaves fullscreen only if it entered it.
let cinemaFullscreen = false;
async function cinema(on: boolean) {
  if (on && !cinemaFullscreen) {
    cinemaFullscreen = await windowAction('enter-cinema');
  } else if (!on && cinemaFullscreen) {
    await windowAction('exit-cinema');
    cinemaFullscreen = false;
  }
}

if (window.top === window && location.origin === 'http://localhost:3018') {
  const main = !navigator.userAgent.includes('ZoffFloating');
  const windows = main && navigator.platform.startsWith('Win');
  let update: Readonly<Record<string, unknown>> | null = null;
  Object.defineProperty(window, 'zoffDesktop', {
    value: Object.freeze({
      version,
      releaseNotes: __ZOFF_RELEASE_NOTES__,
      platform: navigator.platform,
      ...(!navigator.platform.startsWith('Win') && {
        onLauncherRequest: launcherRequests(),
      }),
      ...(windows && { titleBar: windowsTitleBar() }),
      updateState: () => update,
      checkUpdate: () => invoke('desktop_update', { action: 'check' }),
      installUpdate: () => invoke('desktop_update', { action: 'install' }),
      menu: (items: unknown[], at?: { x: number; y: number }) =>
        invoke<string | null>('popup_menu', { items, at: at ?? null }),
      settings: () => invoke('settings'),
      updateSettings: (patch: unknown) => invoke('update_settings', { patch }),
      openAccessibilitySettings: () => invoke('accessibility'),
      nowPlaying: (state: unknown) => {
        void safeWrapAsync(invoke('now_playing', { state }));
      },
      floating: (action: string, roomId?: string) =>
        invoke('floating', { action, roomId: roomId ?? null }),
      cinema,
      cast: Object.freeze({
        startDiscovery: (onDevices: (devices: unknown) => void) => {
          const channel = new Channel<unknown>();
          channel.onmessage = onDevices;
          return invoke('cast_devices', { onDevices: channel });
        },
        stopDiscovery: () => invoke('cast_stop_discovery'),
        connect: (deviceId: string, onEvent: (event: unknown) => void) => {
          const channel = new Channel<unknown>();
          channel.onmessage = onEvent;
          return invoke('cast_connect', { deviceId, onEvent: channel });
        },
        send: (message: string) => invoke('cast_send', { message }),
        disconnect: () => invoke('cast_disconnect'),
      }),
    }),
  });
  if (main) {
    const onState = new Channel<Record<string, unknown>>();
    onState.onmessage = (state) => {
      update = Object.freeze(state);
      window.dispatchEvent(new CustomEvent('zoff-update', { detail: update }));
    };
    void safeWrapAsync(
      invoke('desktop_update', { action: 'connect', onState }),
    );
  }
  openLinksInBrowser();
  if (windows) {
    const active = windowActivity((idle) => {
      void safeWrapAsync(invoke('window_idle', { idle }));
    });
    for (const event of [
      'pointerdown',
      'pointermove',
      'keydown',
      'wheel',
      'zoff-command',
      'focus',
      'blur',
      'resize',
    ]) {
      window.addEventListener(event, active, { capture: true, passive: true });
    }
    document.addEventListener('visibilitychange', active);
  }
  document.addEventListener('mousedown', (event) => {
    if (event.button !== 0 || !isDragTarget(event.target)) return;
    // WebView2 consumes caption clicks with app-region support. Fall back to
    // the second mouse-down on older versions: dragging can swallow mouse-up.
    if (windows && event.detail === 2) {
      void safeWrapAsync(windowAction('toggle-maximize'));
    } else if (event.detail === 1) {
      void safeWrapAsync(windowAction('drag'));
    }
  });
  document.addEventListener('dblclick', (event) => {
    if (event.button !== 0 || !isDragTarget(event.target)) return;
    if (!main || windows) return;
    void safeWrapAsync(windowAction('toggle-maximize'));
  });
  window.addEventListener(
    'DOMContentLoaded',
    () => {
      let lastTheme = '';
      const syncTheme = () => {
        const next = document.documentElement.classList.contains('dark')
          ? 'dark'
          : 'light';
        if (next === lastTheme) return;
        lastTheme = next;
        void safeWrapAsync(invoke('window_theme', { dark: next === 'dark' }));
      };
      new MutationObserver(syncTheme).observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['class'],
      });
      syncTheme();
    },
    { once: true },
  );
}
