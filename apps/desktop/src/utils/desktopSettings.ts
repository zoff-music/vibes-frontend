import { useRoomStore } from '@vibes/shared';
import { usePersistentPlayerStore } from '@vibes/shared/room-library';
import {
  issueReportLink,
  playerSettingsSearchItems,
  type SettingsSearchItem,
  type SettingsTab,
  searchSettings,
} from '@vibes/ui/shared';
import { useDesktopUiStore } from '../stores/desktopUiStore';
import { currentRoomId, navigate } from './navigation';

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

const desktopSettingsSearchItems: readonly SettingsSearchItem[] = [
  ...playerSettingsSearchItems,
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

export function openDesktopSettings(tab: SettingsTab = 'general') {
  const room = useRoomStore.getState().room;
  if (room && currentRoomId(location.pathname) === room.id) {
    const base = `/${encodeURIComponent(room.id)}/settings`;
    navigate(tab === 'room' ? base : `${base}?tab=${tab}`);
    return;
  }

  const ui = useDesktopUiStore.getState();
  const playing =
    ui.floatingRoom?.id ?? usePersistentPlayerStore.getState().activeRoomId;
  ui.openSettings(tab === 'room' && !playing ? 'general' : tab);
}
