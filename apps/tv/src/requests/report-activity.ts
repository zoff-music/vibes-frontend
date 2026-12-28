import { getRoomAnalyticsPath } from '@vibes/api';
import type { ActivityIntent } from '@vibes/models';
import { tvAnalytics, tvPlatform } from '@/lib/api';
import appConfig from '../../app.json';

export function reportActivity(intent: ActivityIntent, roomId: string) {
  return tvAnalytics[intent]({
    path: roomId ? getRoomAnalyticsPath(roomId) : '/tv',
    surface: 'tv',
    app_platform: tvPlatform,
    device_class: 'tv',
    app_version: appConfig.expo.version,
  });
}
