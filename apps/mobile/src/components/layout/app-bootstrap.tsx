import { msw98uiBoldFontFamily, msw98uiFontFamily } from '@vibes/ui/shared';
import { useFonts } from 'expo-font';
import { useEffect, useState } from 'react';
import { LoadingScreen } from '@/components/loading-screen';
import { useAudioMode } from '@/hooks/use-audio-mode';
import {
  readStartupPreferences,
  type StartupPreferences,
} from '@/lib/startup-preferences';
import { ChatPreferenceProvider } from '@/providers/chat-preference-provider';
import { StartupPreferencesContext } from '@/providers/startup-preferences';
import { AppThemeProvider } from '@/providers/theme-provider';
import { RootContent } from './root-content';

export function AppBootstrap() {
  const [fontsLoaded, fontError] = useFonts({
    [msw98uiFontFamily]: require('@vibes/ui/shared/fonts/MSW98UI-Regular.ttf'),
    [msw98uiBoldFontFamily]: require('@vibes/ui/shared/fonts/MSW98UI-Bold.ttf'),
  });

  const [preferences, setPreferences] = useState<StartupPreferences | null>(
    null,
  );
  useAudioMode();
  useEffect(() => {
    let active = true;
    void readStartupPreferences().then((data) => {
      if (active) setPreferences(data);
    });
    return () => {
      active = false;
    };
  }, []);

  if (!preferences || (!fontsLoaded && !fontError)) return <LoadingScreen />;

  return (
    <StartupPreferencesContext value={preferences}>
      <AppThemeProvider>
        <ChatPreferenceProvider>
          <RootContent />
        </ChatPreferenceProvider>
      </AppThemeProvider>
    </StartupPreferencesContext>
  );
}
