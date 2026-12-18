import { useRoomStore } from '@vibes/shared';
import {
  deviceSettingsSearchItems,
  issueReportLink,
  roomSettingsSearchItems,
  type SettingsSearchItem,
  type SettingsTab,
  searchSettings,
} from '@vibes/ui/shared';
import { useDesktopUiStore } from '../stores/desktopUiStore';
import { usePersistentPlayerStore } from '../stores/persistentPlayerStore';

const VALID_SETTINGS_TABS: ReadonlySet<string> = new Set<SettingsTab>([
  'general',
  'appearance',
  'playback',
  'remote',
  'room',
  'shortcuts',
  'about',
]);

export function readSettingsTab(
  search: string,
  fallback: SettingsTab,
): SettingsTab {
  const tab = new URLSearchParams(search).get('tab');
  if (tab && VALID_SETTINGS_TABS.has(tab)) {
    return tab as SettingsTab;
  }
  return fallback;
}

export const platformSettingsSearchItems: readonly SettingsSearchItem[] = [
  ...deviceSettingsSearchItems,
  ...roomSettingsSearchItems,
  {
    id: 'setting-artwork',
    tab: 'appearance',
    title: 'Match cover tint color',
    description: 'Tint the app using the current track’s artwork',
    keywords: ['palette', 'artwork', 'hue', 'colour'],
  },
  {
    id: 'setting-floating-player',
    tab: 'playback',
    title: 'Floating player',
    description: 'Pop out a floating window when leaving a room',
    keywords: [
      'picture in picture',
      'pip',
      'mini player',
      'window',
      'always on top',
    ],
  },
  {
    id: 'setting-auto-rejoin',
    tab: 'playback',
    title: 'Rejoin when you come back',
    description: 'Drop straight back into a room you just left',
    keywords: ['reconnect', 'auto join', 'return'],
  },
];

const desktopSettingsSearchItems: readonly SettingsSearchItem[] = [
  ...platformSettingsSearchItems,
  {
    id: 'setting-sidebar',
    tab: 'appearance',
    title: 'Show sidebar',
    description: 'Keep the library sidebar visible on the left',
    keywords: ['navigation', 'layout', 'panel', 'left'],
  },
  {
    id: 'setting-inspector',
    tab: 'appearance',
    title: 'Show inspector',
    description: 'Show Up Next, Chat, and People beside the player',
    keywords: ['queue', 'right panel', 'layout', 'up next'],
  },
  {
    id: 'setting-tray-icon',
    tab: 'general',
    title: 'Show tray / menu bar icon',
    description:
      'Keep a Zoff icon in the menu bar or system tray with a Now Playing popover',
    keywords: [
      'tray',
      'menu bar',
      'menubar',
      'status bar',
      'system tray',
      'icon',
      'popover',
    ],
  },
  {
    id: 'setting-open-at-login',
    tab: 'general',
    title: 'Open at login',
    description: 'Start Zoff in the background when you log in',
    keywords: ['autostart', 'startup', 'launch', 'boot', 'mac'],
  },
  {
    id: 'setting-default-player',
    tab: 'playback',
    title: 'Use Zoff as the default music player',
    description: 'Answer media keys even when another app played last',
    keywords: [
      'mac',
      'media keys',
      'play key',
      'accessibility',
      'control center',
    ],
  },
  {
    id: 'setting-remote-control',
    tab: 'remote',
    title: 'Remote control',
    description: 'Control playback on this device from your phone',
    keywords: ['remote', 'phone', 'pair', 'qr', 'pairing code', 'control'],
  },
  {
    id: 'setting-shortcuts-navigation',
    tab: 'shortcuts',
    title: 'Navigation shortcuts',
    description: 'Keyboard shortcuts for Settings, Search, and panels',
    keywords: ['keys', 'hotkeys', 'keybindings', 'cmd'],
  },
  {
    id: 'setting-shortcuts-playback',
    tab: 'shortcuts',
    title: 'Room & playback shortcuts',
    description: 'Keyboard shortcuts for adding songs and room controls',
    keywords: ['keys', 'hotkeys', 'keybindings', 'add song', 'play'],
  },
  {
    id: 'setting-about-updates',
    tab: 'about',
    title: 'Software Update',
    description: 'Updates, what’s new and the full changelog',
    keywords: [
      'updates',
      'upgrade',
      'release',
      'install',
      'whats new',
      'release notes',
      'changelog',
    ],
  },
  {
    id: 'setting-about-app',
    tab: 'about',
    title: 'About Zoff',
    description: 'App information and version',
    keywords: ['version', 'desktop'],
  },
  {
    id: 'setting-about-providers',
    tab: 'about',
    title: 'Playback services',
    description: 'Developed with YouTube and SoundCloud playback',
    keywords: ['youtube', 'soundcloud', 'credits', 'attribution'],
  },
  {
    id: 'setting-about-help',
    tab: 'about',
    title: 'Zoff Help & FAQ',
    description: 'Open Zoff documentation and troubleshooting',
    keywords: ['support', 'faq', 'docs', 'privacy', 'terms'],
  },
  {
    id: 'setting-report-issue',
    tab: 'about',
    title: issueReportLink.label,
    description: issueReportLink.description,
    keywords: ['bug', 'bugs', 'issues', 'feedback', 'support', 'problem'],
  },
];

export function searchDesktopSettings(query: string, hasRoom: boolean) {
  return searchSettings(
    query,
    desktopSettingsSearchItems.filter((item) => hasRoom || item.tab !== 'room'),
  );
}

/** Settings outside a room; the room tab needs the room's id. */
export function settingsHref(tab: SettingsTab, roomId?: string | null) {
  if (tab === 'room' && roomId) {
    return `/preferences?tab=room&room=${encodeURIComponent(roomId)}`;
  }
  return `/preferences?tab=${tab}`;
}

/** True when the current pathname belongs to the active room. */
export function isOnCurrentRoomPath(pathname: string): boolean {
  const room = useRoomStore.getState().room;
  if (!room) return false;
  const base = `/${encodeURIComponent(room.id)}`;
  return pathname === base || pathname.startsWith(`${base}/`);
}

/**
 * Where Settings opens. In a room it opens inside the room, so the room keeps
 * playing and has its own section. Elsewhere it opens as its own route or modal.
 */
export function settingsTarget(tab: SettingsTab = 'general') {
  const room = useRoomStore.getState().room;
  const base = room ? `/${encodeURIComponent(room.id)}` : null;
  const path = window.location.pathname;
  if (base && (path === base || path.startsWith(`${base}/`))) {
    return tab === 'room' ? `${base}/settings` : `${base}/settings?tab=${tab}`;
  }
  const playing =
    useDesktopUiStore.getState().floatingRoom?.id ??
    usePersistentPlayerStore.getState().activeRoomId;
  return settingsHref(tab === 'room' && !playing ? 'general' : tab, playing);
}
