import {
  createContext,
  type PropsWithChildren,
  useContext,
  useEffect,
  useMemo,
} from 'react';
import { Appearance, useColorScheme } from 'react-native';
import { useStoredPreference } from '@/hooks/use-stored-preference';
import type { ThemePreference } from '@/lib/startup-preferences';
import { themePreferenceStorageKey } from '@/lib/storage-keys';
import { useStartupPreferences } from '@/providers/startup-preferences';

interface ThemeState {
  preference: ThemePreference;
  resolvedScheme: 'dark' | 'light';
  warning: string;
}

type ThemeContextValue = readonly [
  ThemeState,
  (preference: ThemePreference) => Promise<void>,
];

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function AppThemeProvider({ children }: PropsWithChildren) {
  const systemScheme = useColorScheme();
  const { theme } = useStartupPreferences();
  const [{ value: preference, warning }, setPreference] = useStoredPreference(
    themePreferenceStorageKey,
    theme,
    'Theme changed for this session, but could not be saved.',
  );
  useEffect(() => {
    Appearance.setColorScheme(
      preference === 'auto' ? 'unspecified' : preference,
    );
  }, [preference]);

  const resolvedScheme =
    preference === 'auto'
      ? systemScheme === 'light'
        ? 'light'
        : 'dark'
      : preference;

  const value = useMemo<ThemeContextValue>(
    () => [{ preference, resolvedScheme, warning }, setPreference],
    [preference, resolvedScheme, setPreference, warning],
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useThemePreference() {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error('useThemePreference must be used inside AppThemeProvider');
  }

  return context;
}
