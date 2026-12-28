import type { ActivityIntent } from '@vibes/models';
import { DeviceType, deviceType } from 'expo-device';
import { Platform } from 'react-native';
import { mobileAnalytics } from '@/lib/api';
import appConfig from '../../app.json';

export function reportActivity(intent: ActivityIntent, path: string) {
  return mobileAnalytics[intent]({
    path,
    surface: 'mobile',
    app_platform: Platform.OS === 'ios' ? 'ios' : 'android',
    app_version: appConfig.expo.version,
    device_class:
      deviceType === DeviceType.TABLET
        ? 'tablet'
        : deviceType === DeviceType.PHONE
          ? 'phone'
          : 'other',
  });
}
