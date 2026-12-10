import { NativePressFeedbackContext } from '@vibes/ui/native';
import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { ToastProvider } from '@/components/toast';
import { useAppTheme } from '@/hooks/use-app-theme';
import { triggerSelectionFeedback } from '@/lib/interaction-feedback';
import { AppProvider } from '@/providers/app-provider';
import { ControlMaterialProvider } from '@/providers/control-material-provider';
import { CoverTintProvider } from '@/providers/cover-tint-provider';
import { RoomLibraryProvider } from '@/providers/room-library-provider';
import { RoomPlayerLayoutProvider } from '@/providers/room-player-layout-provider';
import { useThemePreference } from '@/providers/theme-provider';
import { RoomRuntime } from './room-runtime';

function SystemBackgroundSync() {
  const theme = useAppTheme();

  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(theme.background);
  }, [theme.background]);

  return null;
}

export function RootContent() {
  const [{ resolvedScheme }] = useThemePreference();

  return (
    <GestureHandlerRootView className="bg-mobile-background dark:bg-mobile-dark-background flex-1">
      <ThemeProvider
        value={resolvedScheme === 'light' ? DefaultTheme : DarkTheme}
      >
        <NativePressFeedbackContext value={triggerSelectionFeedback}>
          <ToastProvider>
            <AppProvider>
              <CoverTintProvider>
                <SystemBackgroundSync />
                <RoomLibraryProvider>
                  <StatusBar
                    style={resolvedScheme === 'dark' ? 'light' : 'dark'}
                  />
                  <ControlMaterialProvider>
                    <RoomPlayerLayoutProvider>
                      <RoomRuntime />
                    </RoomPlayerLayoutProvider>
                  </ControlMaterialProvider>
                </RoomLibraryProvider>
              </CoverTintProvider>
            </AppProvider>
          </ToastProvider>
        </NativePressFeedbackContext>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
