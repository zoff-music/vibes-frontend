import { createContext, useContext } from 'react';
import type { StartupPreferences } from '@/lib/startup-preferences';

export const StartupPreferencesContext =
  createContext<StartupPreferences | null>(null);

export function useStartupPreferences() {
  const preferences = useContext(StartupPreferencesContext);
  if (!preferences) throw new Error('Startup preferences are required');
  return preferences;
}
