import { getRoomAnalyticsPath, type PlausiblePageview } from '@vibes/api';
import { PlaybackActivityProvider, usePlaybackHeartbeat } from '@vibes/shared';
import { DeviceType, deviceType } from 'expo-device';
import { usePathname } from 'expo-router';
import { type PropsWithChildren, useEffect, useMemo } from 'react';
import { Platform } from 'react-native';
import { mobileAnalytics } from '@/lib/analytics';
import { useRoomSession } from '@/providers/app-provider';
import appConfig from '../../../app.json';

export function MobileAnalytics({ children }: PropsWithChildren) {
  const pathname = usePathname();
  const { controllerRemote, roomId } = useRoomSession();
  const analyticsPath = roomId
    ? getRoomAnalyticsPath(roomId)
    : controllerRemote?.roomId
      ? getRoomAnalyticsPath(controllerRemote.roomId)
      : pathname;

  const pageview = useMemo<PlausiblePageview>(
    () => ({
      path: analyticsPath,
      surface: 'mobile',
      app_platform: Platform.OS === 'ios' ? 'ios' : 'android',
      app_version: appConfig.expo.version,
      device_class:
        deviceType === DeviceType.TABLET
          ? 'tablet'
          : deviceType === DeviceType.PHONE
            ? 'phone'
            : 'other',
    }),
    [analyticsPath],
  );
  useEffect(() => {
    void mobileAnalytics.trackPageview(pageview);
  }, [pageview]);
  const heartbeat = usePlaybackHeartbeat(roomId, () =>
    mobileAnalytics.trackPlayback(pageview),
  );

  return (
    <PlaybackActivityProvider value={heartbeat}>
      {children}
    </PlaybackActivityProvider>
  );
}
