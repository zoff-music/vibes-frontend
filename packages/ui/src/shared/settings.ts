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

export const deviceSettingsSearchItems: readonly SettingsSearchItem[] = [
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
    id: 'setting-show-chat',
    tab: 'appearance',
    title: 'Show chat',
    description: 'Show room chat in the inspector',
    keywords: ['messages', 'conversation', 'hide chat'],
  },
];

export const roomSettingsSearchItems: readonly SettingsSearchItem[] = [
  {
    id: 'setting-room-mode',
    tab: 'room',
    title: 'Room mode',
    description: 'Switch between Server mode and Host mode',
    keywords: ['server', 'host', 'playback', 'control'],
  },
  {
    id: 'setting-room-skip-allowed',
    tab: 'room',
    title: 'Only admins can skip',
    description: 'Prevent listeners from skipping items',
    keywords: ['skip', 'permissions', 'admin'],
  },
  {
    id: 'setting-room-democratic-skip',
    tab: 'room',
    title: 'Vote to skip',
    description: 'Require listener votes to skip in Server mode',
    keywords: ['democratic', 'voting', 'skip'],
  },
  {
    id: 'setting-room-remove-on-play',
    tab: 'room',
    title: 'Remove after playing',
    description: 'Remove played songs or videos from the queue',
    keywords: ['queue', 'delete', 'played', 'auto remove'],
  },
  {
    id: 'setting-room-only-admin-add',
    tab: 'room',
    title: 'Only admins can add',
    description: 'Let listeners vote while only admins add to the queue',
    keywords: ['queue', 'lock', 'permissions', 'admin'],
  },
  {
    id: 'setting-room-allow-duplicates',
    tab: 'room',
    title: 'Allow duplicates',
    description: 'Allow queueing the same song or video more than once',
    keywords: ['repeat', 'duplicate', 'queue'],
  },
  {
    id: 'setting-room-playlist-import',
    tab: 'room',
    title: 'Playlist import',
    description: 'Paste a playlist link to queue all items at once',
    keywords: ['import', 'youtube playlist', 'soundcloud playlist'],
  },
  {
    id: 'setting-room-sources',
    tab: 'room',
    title: 'Sources',
    description: 'Enable or disable YouTube and SoundCloud for this room',
    keywords: ['youtube', 'soundcloud', 'providers'],
  },
  {
    id: 'setting-room-public',
    tab: 'room',
    title: 'Public room',
    description: 'List this room in Discover so anyone can find it',
    keywords: ['visibility', 'discover', 'private', 'unlisted'],
  },
  {
    id: 'setting-room-admin',
    tab: 'room',
    title: 'Admin password',
    description: 'Log in as admin or set a password to claim this room',
    keywords: ['password', 'login', 'owner', 'claim', 'auth'],
  },
];

export function searchSettings(
  query: string,
  items: readonly SettingsSearchItem[],
): SettingsSearchItem[] {
  const terms = query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter((term) => term.length > 0);
  if (terms.length === 0) return [];

  const scored: { item: SettingsSearchItem; score: number }[] = [];
  for (const item of items) {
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

export const playerSettingsSearchItems: readonly SettingsSearchItem[] = [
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
    id: 'setting-auto-rejoin',
    tab: 'playback',
    title: 'Rejoin when you come back',
    description: 'Drop straight back into a room you just left',
    keywords: ['reconnect', 'auto join', 'return'],
  },
];
