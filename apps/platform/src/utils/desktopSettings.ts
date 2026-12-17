import { useRoomStore } from '@vibes/shared';
import { issueReportLink } from '@vibes/ui/shared';
import { useDesktopUiStore } from '../stores/desktopUiStore';
import { usePersistentPlayerStore } from '../stores/persistentPlayerStore';

export type SettingsTab =
  | 'general'
  | 'appearance'
  | 'playback'
  | 'agents'
  | 'remote'
  | 'room'
  | 'shortcuts'
  | 'about';

export interface SettingsSearchItem {
  readonly id: string;
  readonly tab: SettingsTab;
  readonly title: string;
  readonly description: string;
  readonly keywords: readonly string[];
  readonly requiresRoom?: boolean;
}

export const SETTINGS_TAB_LABELS: Readonly<Record<SettingsTab, string>> = {
  general: 'General',
  appearance: 'Appearance',
  playback: 'Playback',
  agents: 'AI agents',
  remote: 'Remote Control',
  room: 'Room',
  shortcuts: 'Shortcuts',
  about: 'About',
};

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

export const desktopSettingsSearchItems: readonly SettingsSearchItem[] = [
  {
    id: 'setting-display-name',
    tab: 'general',
    title: 'Display name',
    description: 'Your name in chat and each room’s People list',
    keywords: ['account', 'profile', 'username', 'nickname', 'identity'],
  },
  {
    id: 'setting-theme',
    tab: 'appearance',
    title: 'Theme',
    description: 'Choose Auto, Light, or Dark appearance',
    keywords: ['dark mode', 'light mode', 'color', 'colour', 'system'],
  },
  {
    id: 'setting-artwork',
    tab: 'appearance',
    title: 'Match cover tint color',
    description: 'Tint the app using the current track’s artwork',
    keywords: ['palette', 'artwork', 'hue', 'colour'],
  },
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
    id: 'setting-show-chat',
    tab: 'appearance',
    title: 'Show chat',
    description: 'Show room chat in the inspector',
    keywords: ['messages', 'conversation', 'hide chat'],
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
    id: 'setting-room-mode',
    tab: 'room',
    title: 'Room mode',
    description: 'Switch between Server mode and Host mode',
    keywords: ['server', 'host', 'playback', 'control'],
    requiresRoom: true,
  },
  {
    id: 'setting-room-skip-allowed',
    tab: 'room',
    title: 'Only admins can skip',
    description: 'Prevent listeners from skipping items',
    keywords: ['skip', 'permissions', 'admin'],
    requiresRoom: true,
  },
  {
    id: 'setting-room-democratic-skip',
    tab: 'room',
    title: 'Vote to skip',
    description: 'Require listener votes to skip in Server mode',
    keywords: ['democratic', 'voting', 'skip'],
    requiresRoom: true,
  },
  {
    id: 'setting-room-remove-on-play',
    tab: 'room',
    title: 'Remove after playing',
    description: 'Remove played songs or videos from the queue',
    keywords: ['queue', 'delete', 'played', 'auto remove'],
    requiresRoom: true,
  },
  {
    id: 'setting-room-only-admin-add',
    tab: 'room',
    title: 'Only admins can add',
    description: 'Let listeners vote while only admins add to the queue',
    keywords: ['queue', 'lock', 'permissions', 'admin'],
    requiresRoom: true,
  },
  {
    id: 'setting-room-allow-duplicates',
    tab: 'room',
    title: 'Allow duplicates',
    description: 'Allow queueing the same song or video more than once',
    keywords: ['repeat', 'duplicate', 'queue'],
    requiresRoom: true,
  },
  {
    id: 'setting-room-playlist-import',
    tab: 'room',
    title: 'Playlist import',
    description: 'Paste a playlist link to queue all items at once',
    keywords: ['import', 'youtube playlist', 'soundcloud playlist'],
    requiresRoom: true,
  },
  {
    id: 'setting-room-sources',
    tab: 'room',
    title: 'Sources',
    description: 'Enable or disable YouTube and SoundCloud for this room',
    keywords: ['youtube', 'soundcloud', 'providers'],
    requiresRoom: true,
  },
  {
    id: 'setting-room-public',
    tab: 'room',
    title: 'Public room',
    description: 'List this room in Discover so anyone can find it',
    keywords: ['visibility', 'discover', 'private', 'unlisted'],
    requiresRoom: true,
  },
  {
    id: 'setting-room-admin',
    tab: 'room',
    title: 'Admin password',
    description: 'Log in as admin or set a password to claim this room',
    keywords: ['password', 'login', 'owner', 'claim', 'auth'],
    requiresRoom: true,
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

export function searchDesktopSettings(
  query: string,
  hasRoom: boolean,
  items: readonly SettingsSearchItem[] = desktopSettingsSearchItems,
): SettingsSearchItem[] {
  const terms = query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter((term) => term.length > 0);
  if (terms.length === 0) return [];

  const available = items.filter((item) => !item.requiresRoom || hasRoom);

  const scored: { item: SettingsSearchItem; score: number }[] = [];
  for (const item of available) {
    const titleLower = item.title.toLowerCase();
    const sectionLower = SETTINGS_TAB_LABELS[item.tab].toLowerCase();
    const haystack = [
      titleLower,
      item.description.toLowerCase(),
      sectionLower,
      ...item.keywords.map((keyword) => keyword.toLowerCase()),
    ].join(' ');

    if (!terms.every((term) => haystack.includes(term))) continue;

    let score = 0;
    for (const term of terms) {
      if (titleLower.startsWith(term)) score += 6;
      else if (titleLower.includes(term)) score += 4;
      else if (sectionLower.includes(term)) score += 2;
      else score += 1;
    }
    scored.push({ item, score });
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.map((entry) => entry.item);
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
