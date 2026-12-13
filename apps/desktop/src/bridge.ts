import {
  checkUpdate,
  installUpdate,
  startUpdates,
  updateState,
} from './updates';

declare const __ZOFF_UPDATES_ENABLED__: boolean;
/** This version's CHANGELOG.md notes, embedded at build time. */
declare const __ZOFF_RELEASE_NOTES__: string;

import { Channel, invoke } from '@tauri-apps/api/core';
import { LogicalPosition } from '@tauri-apps/api/dpi';
import {
  Menu,
  MenuItem,
  type MenuOptions,
  Submenu,
} from '@tauri-apps/api/menu';
import { getCurrentWindow } from '@tauri-apps/api/window';
import { changelogUrl } from '@vibes/shared/changelog';
import { safeWrapAsync } from '@vibes/shared/wrap';
import { version } from '../src-tauri/tauri.conf.json';
import { externalLink } from './links';

interface NativeMenuItem {
  id?: string;
  label?: string;
  type?: 'normal' | 'separator' | 'checkbox' | 'radio' | 'share';
  checked?: boolean;
  enabled?: boolean;
  accelerator?: string;
  url?: string;
  submenu?: NativeMenuItem[];
}

interface NowPlayingState {
  roomId?: string | null;
  roomName?: string | null;
  title?: string | null;
  isPlaying?: boolean;
  canPlay?: boolean;
  canSkip?: boolean;
}

const command = (detail: string) =>
  window.dispatchEvent(new CustomEvent('zoff-command', { detail }));

function menuItems(
  items: NativeMenuItem[],
  select: (id: string) => void,
  anchor?: { x: number; y: number },
  depth = 0,
): NonNullable<MenuOptions['items']> {
  if (depth > 3) return [];
  return items.slice(0, 60).map((item) => {
    if (item.type === 'separator') return { item: 'Separator' as const };
    const text = (item.label ?? '').slice(0, 120);
    if (item.submenu)
      return {
        text,
        items: menuItems(item.submenu, select, anchor, depth + 1),
      };
    return {
      text,
      enabled: item.enabled !== false,
      ...((item.type === 'checkbox' || item.type === 'radio') && {
        checked: Boolean(item.checked),
      }),
      action: () => {
        if (item.type === 'share' && item.url) {
          void safeWrapAsync(
            invoke('share', {
              url: item.url,
              x: anchor?.x ?? null,
              y: anchor?.y ?? null,
            }),
          );
        } else if (item.id) select(item.id);
      },
    };
  });
}

async function popup(
  items: NativeMenuItem[],
  at?: { x: number; y: number },
): Promise<string | null> {
  let chosen: string | null = null;
  const menu = await Menu.new({
    items: menuItems(
      items,
      (id) => {
        chosen = id;
      },
      at,
    ),
  });
  const [error] = await safeWrapAsync(
    menu.popup(at ? new LogicalPosition(at.x, at.y) : undefined),
  );
  await menu.close();
  if (error) throw error;
  return chosen;
}

// Playback goes through the shell so it reaches whichever window is playing
// (the floating player while it is open).
const playbackCommands = new Set([
  'play-pause',
  'next',
  'previous',
  'resume',
  'volume-up',
  'volume-down',
  'mute',
]);

interface DynamicMenuHandles {
  playPause: MenuItem;
  next: MenuItem;
  resume: MenuItem;
  roomItems: MenuItem[];
}

let menuHandles: DynamicMenuHandles | null = null;
let lastNowPlayingSig = '';
let lastMenuState: NowPlayingState = {};

async function syncMenuHandles(state: NowPlayingState) {
  lastMenuState = state;
  if (!menuHandles) return;
  const inRoom = Boolean(state.roomId);
  const canPlay = !inRoom || Boolean(state.canPlay);
  const canSkip = Boolean(state.canSkip);
  const isPlaying = Boolean(state.isPlaying);

  await safeWrapAsync(
    Promise.all([
      menuHandles.playPause.setText(
        isPlaying ? 'Pause (Space)' : 'Play (Space)',
      ),
      menuHandles.playPause.setEnabled(canPlay),
      menuHandles.next.setEnabled(canSkip),
      menuHandles.resume.setEnabled(!inRoom),
      ...menuHandles.roomItems.map((entry) => entry.setEnabled(inRoom)),
    ]),
  );
}

async function installMenu(windows: boolean) {
  const separator = { item: 'Separator' as const };
  const dispatchItem = (id: string) => {
    if (playbackCommands.has(id)) {
      void safeWrapAsync(invoke('native_command', { command: id }));
    } else command(id);
  };
  const item = (id: string, text: string, accelerator?: string) => ({
    id,
    text,
    ...(accelerator && { accelerator }),
    action: () => dispatchItem(id),
  });
  const tracked = (
    id: string,
    text: string,
    enabled: boolean,
    accelerator?: string,
  ) =>
    MenuItem.new({
      id,
      text,
      enabled,
      ...(accelerator && { accelerator }),
      action: () => dispatchItem(id),
    });

  // Track room- and playback-dependent items so we can update them in place
  // without rebuilding the macOS menu bar.
  const [
    inspectorQueue,
    inspectorChat,
    inspectorPeople,
    inspectorToggle,
    playPause,
    next,
    volumeUp,
    volumeDown,
    mute,
    resume,
    addSongs,
    copyLink,
    shareRoom,
    favouriteRoom,
    roomSettings,
  ] = await Promise.all([
    tracked('inspector-queue', 'Up Next', false, 'Alt+CmdOrCtrl+1'),
    tracked('inspector-chat', 'Chat', false, 'Alt+CmdOrCtrl+2'),
    tracked('inspector-people', 'People', false, 'Alt+CmdOrCtrl+3'),
    tracked('inspector', 'Toggle Inspector', false, 'Alt+CmdOrCtrl+0'),
    tracked('play-pause', 'Play (Space)', true),
    tracked('next', windows ? 'Next (Ctrl+→)' : 'Next (⌘→)', false),
    tracked(
      'volume-up',
      windows ? 'Volume Up (Ctrl+↑)' : 'Volume Up (⌘↑)',
      false,
    ),
    tracked(
      'volume-down',
      windows ? 'Volume Down (Ctrl+↓)' : 'Volume Down (⌘↓)',
      false,
    ),
    tracked('mute', windows ? 'Mute (Ctrl+Alt+↓)' : 'Mute (⌥⌘↓)', false),
    tracked('resume', 'Resume Last Room', true, 'Shift+CmdOrCtrl+P'),
    tracked('add', 'Add to Queue…', false, 'CmdOrCtrl+K'),
    tracked('copy-link', 'Copy Room Link', false, 'Shift+CmdOrCtrl+C'),
    tracked('share', 'Share Room…', false),
    tracked('favourite', 'Favourite', false, 'CmdOrCtrl+D'),
    tracked('room-settings', 'Room Settings…', false, 'Shift+CmdOrCtrl+,'),
  ]);

  const [viewSubmenu, controlsSubmenu, roomSubmenu] = await Promise.all([
    Submenu.new({
      text: 'View',
      items: [
        item('sidebar', 'Toggle Sidebar', 'Shift+CmdOrCtrl+L'),
        separator,
        inspectorQueue,
        inspectorChat,
        inspectorPeople,
        inspectorToggle,
        separator,
        item('back', 'Back', 'CmdOrCtrl+['),
        item('forward', 'Forward', 'CmdOrCtrl+]'),
        separator,
        { item: 'Fullscreen' },
      ],
    }),
    Submenu.new({
      text: 'Controls',
      items: [
        playPause,
        next,
        separator,
        volumeUp,
        volumeDown,
        mute,
        separator,
        resume,
      ],
    }),
    Submenu.new({
      text: 'Room',
      items: [
        addSongs,
        copyLink,
        shareRoom,
        separator,
        favouriteRoom,
        roomSettings,
      ],
    }),
  ]);

  // Space, Cmd+Arrow and Opt+Cmd+Down are handled by the page so they keep
  // working in text fields; their menu items carry no accelerator.
  const menu = await Menu.new({
    items: [
      {
        text: 'Zoff',
        items: [
          item('about', 'About Zoff'),
          {
            id: 'check-updates',
            text: 'Check for Updates…',
            action: () => {
              command('about');
              void checkUpdate();
            },
          },
          separator,
          item('settings', 'Settings…', 'CmdOrCtrl+,'),
          separator,
          ...(navigator.platform.includes('Mac')
            ? [
                { item: 'Services' as const },
                separator,
                { item: 'Hide' as const },
                { item: 'HideOthers' as const },
                { item: 'ShowAll' as const },
                separator,
              ]
            : []),
          { item: 'Quit' },
        ],
      },
      {
        text: 'File',
        items: [
          item('create', 'New Room', 'CmdOrCtrl+N'),
          item('generate', 'Generate Room with AI…', 'Alt+CmdOrCtrl+N'),
          separator,
          item('library', 'Library', 'CmdOrCtrl+L'),
          item('search', 'Find…', 'CmdOrCtrl+F'),
          separator,
          { item: 'CloseWindow' },
        ],
      },
      {
        text: 'Edit',
        items: [
          { item: 'Undo' },
          { item: 'Redo' },
          separator,
          { item: 'Cut' },
          { item: 'Copy' },
          { item: 'Paste' },
          { item: 'SelectAll' },
        ],
      },
      viewSubmenu,
      controlsSubmenu,
      roomSubmenu,
      {
        text: 'Window',
        items: [
          { item: 'Minimize' },
          { item: 'Zoom' },
          separator,
          ...(navigator.platform.includes('Mac')
            ? [{ item: 'BringAllToFront' as const }]
            : []),
        ],
      },
      {
        text: 'Help',
        items: [
          {
            id: 'help',
            text: 'Zoff Help',
            action: () => window.open('https://zoff.me/faq', '_blank'),
          },
          {
            id: 'release-notes',
            text: 'Release Notes',
            action: () => window.open(changelogUrl('desktop'), '_blank'),
          },
        ],
      },
    ],
  });
  if (windows) {
    await invoke('install_title_bar', { rid: menu.rid });
  } else {
    await menu.setAsAppMenu();
  }
  menuHandles = {
    playPause,
    next,
    resume,
    roomItems: [
      inspectorQueue,
      inspectorChat,
      inspectorPeople,
      inspectorToggle,
      volumeUp,
      volumeDown,
      mute,
      addSongs,
      copyLink,
      shareRoom,
      favouriteRoom,
      roomSettings,
    ],
  };
  await syncMenuHandles(lastMenuState);
  return menu;
}

// Keep one live native menu across sidebar toggles, routes and cinema mode.
// The platform mounts the replacement controls before we remove the frame.
function windowsTitleBar() {
  const current = getCurrentWindow();
  let installed: Promise<Menu> | null = null;
  const appMenu = () => (installed ??= installMenu(true));
  return Object.freeze({
    install: async () => {
      await appMenu();
    },
    popup: async (at: { x: number; y: number }) => {
      const menu = await appMenu();
      await menu.popup(new LogicalPosition(at.x, at.y));
    },
    minimize: () => current.minimize(),
    isMaximized: () => current.isMaximized(),
    toggleMaximize: () => current.toggleMaximize(),
    close: () => current.close(),
  });
}

const isDragTarget = (target: EventTarget | null) =>
  target instanceof Element &&
  Boolean(target.closest('.desktop-drag')) &&
  !target.closest('a,button,form,input,label,nav,[role="menu"]');

const openExternal = (url: URL) =>
  void safeWrapAsync(invoke('open_external', { url: url.href }));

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
  const current = getCurrentWindow();
  if (!on) {
    if (cinemaFullscreen) await current.setFullscreen(false);
    cinemaFullscreen = false;
    return;
  }
  if (await current.isFullscreen()) return;
  await current.setFullscreen(true);
  cinemaFullscreen = true;
}

if (window.top === window && location.origin === 'http://localhost:3018') {
  const main = getCurrentWindow().label === 'main';
  const windows = main && navigator.platform.startsWith('Win');
  Object.defineProperty(window, 'zoffDesktop', {
    value: Object.freeze({
      version,
      releaseNotes: __ZOFF_RELEASE_NOTES__,
      platform: navigator.platform,
      ...(windows && { titleBar: windowsTitleBar() }),
      updateState,
      checkUpdate,
      installUpdate,
      menu: popup,
      settings: () => invoke('settings'),
      updateSettings: (patch: unknown) => invoke('update_settings', { patch }),
      openAccessibilitySettings: () => invoke('accessibility'),
      nowPlaying: (raw: unknown) => {
        const state = (raw ?? {}) as NowPlayingState;
        // The tray mirrors every change (song, position, volume); the native
        // menus only need the controls' enabled state.
        void safeWrapAsync(invoke('now_playing', { state }));
        const sig = `${state.roomId ?? ''}|${state.isPlaying ? 1 : 0}|${state.canPlay ? 1 : 0}|${state.canSkip ? 1 : 0}`;
        if (sig === lastNowPlayingSig) return;
        lastNowPlayingSig = sig;
        void syncMenuHandles(state);
      },
      trayState: () => invoke('tray_state'),
      trayCommand: (command: string) => invoke('tray_command', { command }),
      trayResize: (height: number) => invoke('tray_resize', { height }),
      floating: (action: string, roomId?: string) =>
        invoke('floating', { action, roomId: roomId ?? null }),
      cinema,
      cast: Object.freeze({
        devices: () => invoke('cast_devices'),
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
  if (main) startUpdates(__ZOFF_UPDATES_ENABLED__);
  if (getCurrentWindow().label !== 'tray') openLinksInBrowser();
  document.addEventListener('mousedown', (event) => {
    if (event.button !== 0 || !isDragTarget(event.target)) return;
    // WebView2 consumes caption clicks with app-region support. Fall back to
    // the second mouse-down on older versions: dragging can swallow mouse-up.
    if (windows && event.detail === 2) {
      void safeWrapAsync(getCurrentWindow().toggleMaximize());
    } else if (event.detail === 1) {
      void safeWrapAsync(getCurrentWindow().startDragging());
    }
  });
  document.addEventListener('dblclick', (event) => {
    if (event.button !== 0 || !isDragTarget(event.target)) return;
    if (!main || windows) return;
    void safeWrapAsync(getCurrentWindow().toggleMaximize());
  });
  window.addEventListener(
    'DOMContentLoaded',
    () => {
      // On Windows the main toolbar installs its own window-scoped menu.
      if (main && !windows) {
        void safeWrapAsync(installMenu(false));
      }
      let lastTheme = '';
      const syncTheme = () => {
        const next = document.documentElement.classList.contains('dark')
          ? 'dark'
          : 'light';
        if (next === lastTheme) return;
        lastTheme = next;
        void safeWrapAsync(getCurrentWindow().setTheme(next));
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
