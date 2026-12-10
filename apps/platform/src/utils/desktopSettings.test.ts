import { describe, expect, it } from 'vitest';
import {
  readSettingsTab,
  searchDesktopSettings,
  settingsHref,
} from './desktopSettings';

describe('readSettingsTab', () => {
  it('reads valid tabs from query string', () => {
    expect(readSettingsTab('?tab=appearance', 'general')).toBe('appearance');
    expect(readSettingsTab('?tab=playback', 'general')).toBe('playback');
    expect(readSettingsTab('?tab=room', 'general')).toBe('room');
    expect(readSettingsTab('?tab=shortcuts', 'general')).toBe('shortcuts');
    expect(readSettingsTab('?tab=about', 'general')).toBe('about');
    expect(readSettingsTab('?tab=remote', 'general')).toBe('remote');
  });

  it('falls back when tab is missing or unknown', () => {
    expect(readSettingsTab('', 'room')).toBe('room');
    expect(readSettingsTab('?tab=unknown', 'general')).toBe('general');
  });
});

describe('searchDesktopSettings', () => {
  it('returns empty results for blank queries', () => {
    expect(searchDesktopSettings('', true)).toEqual([]);
    expect(searchDesktopSettings('   ', true)).toEqual([]);
  });

  it('ranks title matches first and matches keywords', () => {
    const themeResults = searchDesktopSettings('dark mode', false);
    expect(themeResults[0]?.id).toBe('setting-theme');

    const mediaKeyResults = searchDesktopSettings('media keys', false);
    expect(mediaKeyResults[0]?.id).toBe('setting-default-player');

    const trayResults = searchDesktopSettings('tray icon', false);
    expect(trayResults[0]?.id).toBe('setting-tray-icon');

    const menuBarResults = searchDesktopSettings('menu bar', false);
    expect(menuBarResults[0]?.id).toBe('setting-tray-icon');
  });

  it('excludes room settings when no room is active', () => {
    expect(searchDesktopSettings('duplicates', false)).toEqual([]);
    const withRoom = searchDesktopSettings('duplicates', true);
    expect(withRoom[0]?.id).toBe('setting-room-allow-duplicates');
    expect(withRoom[0]?.tab).toBe('room');
  });
});

describe('settingsHref', () => {
  it('includes room id only for the room section', () => {
    expect(settingsHref('appearance', 'electro')).toBe(
      '/preferences?tab=appearance',
    );
    expect(settingsHref('room', 'electro')).toBe(
      '/preferences?tab=room&room=electro',
    );
  });
});
