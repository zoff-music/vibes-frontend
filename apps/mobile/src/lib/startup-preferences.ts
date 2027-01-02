import { getSecureValue } from './secure-storage';
import {
  chatPreferenceStorageKey,
  coverTintPreferenceStorageKey,
  playerPreferenceStorageKey,
  remoteStorageKey,
  remoteTokenStorageKey,
  themePreferenceStorageKey,
} from './storage-keys';

export type ThemePreference = 'auto' | 'dark' | 'light';

export interface StoredRemoteSession {
  controllerToken: string;
  id: string;
}

export interface StartupPreferences {
  chat: boolean;
  coverTint: boolean;
  player: boolean;
  theme: ThemePreference;
  remoteSession: StoredRemoteSession | null;
}

// Read local settings together. Opening the app never waits on an API response.
export async function readStartupPreferences(): Promise<StartupPreferences> {
  const [
    [, chat],
    [, coverTint],
    [, player],
    [, theme],
    [, id],
    [, controllerToken],
  ] = await Promise.all([
    getSecureValue(chatPreferenceStorageKey),
    getSecureValue(coverTintPreferenceStorageKey),
    getSecureValue(playerPreferenceStorageKey),
    getSecureValue(themePreferenceStorageKey),
    getSecureValue(remoteStorageKey),
    getSecureValue(remoteTokenStorageKey),
  ]);
  return {
    chat: chat !== 'false',
    coverTint: coverTint === 'true',
    player: player !== 'false',
    theme: theme === 'dark' || theme === 'light' ? theme : 'auto',
    remoteSession: id && controllerToken ? { id, controllerToken } : null,
  };
}
