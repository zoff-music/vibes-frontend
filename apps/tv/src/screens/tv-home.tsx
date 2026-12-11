import { getRoomAnalyticsPath } from '@vibes/api';
import { msw98uiBoldFontFamily, msw98uiFontFamily } from '@vibes/ui/shared';
import { useFonts } from 'expo-font';
import { useEffect, useState } from 'react';
import { BackHandler, StatusBar, View } from 'react-native';
import { TvLoadingScreen } from '@/components/tv-loading-screen';
import { useTvSession } from '@/hooks/use-tv-session';
import { tvAnalytics } from '@/lib/analytics';
import { LandingScreen } from '@/screens/landing-screen';
import { RoomScreen } from '@/screens/room-screen';
import appConfig from '../../app.json';
import '@/global.css';

export function TvHome() {
  const [fontsLoaded] = useFonts({
    [msw98uiFontFamily]: require('@vibes/ui/shared/fonts/MSW98UI-Regular.ttf'),
    [msw98uiBoldFontFamily]: require('@vibes/ui/shared/fonts/MSW98UI-Bold.ttf'),
  });
  const [session, sessionActions] = useTvSession();
  const [isAIMode, setIsAIMode] = useState(false);

  useEffect(() => {
    const path = session.roomId ? getRoomAnalyticsPath(session.roomId) : '/tv';
    void tvAnalytics.trackPageview({
      path,
      surface: 'tv',
      app_platform: 'android-tv',
      device_class: 'tv',
      app_version: appConfig.expo.version,
    });
  }, [session.roomId]);

  useEffect(() => {
    if (!session.roomId) return;

    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        sessionActions.leaveRoom();

        return true;
      },
    );

    return () => subscription.remove();
  }, [session.roomId, sessionActions.leaveRoom]);

  if (!fontsLoaded || session.hydrating) return <TvLoadingScreen />;

  let screen = (
    <LandingScreen
      isAIMode={isAIMode}
      sessionActions={sessionActions}
      session={session}
      onToggleAIMode={() => setIsAIMode((current) => !current)}
    />
  );

  if (session.room && session.roomId) {
    screen = <RoomScreen session={session} sessionActions={sessionActions} />;
  }

  return (
    <View className="bg-tv-background flex-1">
      <StatusBar hidden />
      <View className="absolute inset-0 opacity-40">
        <View className="bg-primary/10 absolute inset-x-0 bottom-0 h-1/3" />
        <View className="bg-accent/5 absolute top-0 right-0 h-80 w-80 rounded-full" />
        <View className="bg-primary/10 absolute bottom-0 left-1/4 h-96 w-96 rounded-full" />
      </View>
      {screen}
    </View>
  );
}
