import { beforeEach, expect, it, vi } from 'vitest';
import { getSecureValue } from './secure-storage';
import { readStartupPreferences } from './startup-preferences';
import {
  chatPreferenceStorageKey,
  coverTintPreferenceStorageKey,
  playerPreferenceStorageKey,
  remoteStorageKey,
  remoteTokenStorageKey,
  themePreferenceStorageKey,
} from './storage-keys';

vi.mock('./secure-storage', () => ({ getSecureValue: vi.fn() }));

const stored = new Map<string, string>();
beforeEach(() => {
  stored.clear();
  vi.mocked(getSecureValue).mockReset();
  vi.mocked(getSecureValue).mockImplementation(async (key) => [
    null,
    stored.get(key) ?? null,
  ]);
});

it('uses local defaults on a fresh install or when secure storage is unavailable', async () => {
  const defaults = {
    chat: true,
    coverTint: false,
    player: true,
    theme: 'auto',
    remoteSession: null,
  };
  expect(await readStartupPreferences()).toEqual(defaults);
  vi.mocked(getSecureValue).mockResolvedValue([
    new Error('Storage unavailable'),
    null,
  ]);
  expect(await readStartupPreferences()).toEqual(defaults);
});

it('restores all preferences and a complete remote session in a single read per key', async () => {
  stored.set(chatPreferenceStorageKey, 'false');
  stored.set(playerPreferenceStorageKey, 'false');
  stored.set(coverTintPreferenceStorageKey, 'true');
  stored.set(themePreferenceStorageKey, 'dark');
  stored.set(remoteStorageKey, 'screen');
  stored.set(remoteTokenStorageKey, 'pair');
  const result = await readStartupPreferences();
  expect(result).toEqual({
    chat: false,
    coverTint: true,
    player: false,
    theme: 'dark',
    remoteSession: { id: 'screen', controllerToken: 'pair' },
  });
  expect(
    vi
      .mocked(getSecureValue)
      .mock.calls.map(([key]) => key)
      .sort(),
  ).toEqual([...stored.keys()].sort());
});

it.each([remoteStorageKey, remoteTokenStorageKey])(
  'ignores a partial session containing only %s',
  async (key) => {
    stored.set(key, 'partial');
    stored.set(themePreferenceStorageKey, 'invalid');
    expect(await readStartupPreferences()).toMatchObject({
      remoteSession: null,
      theme: 'auto',
    });
  },
);
