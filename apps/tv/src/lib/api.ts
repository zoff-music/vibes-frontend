import {
  createApiClientWithBaseUrl,
  createApiV3ClientWithBaseUrl,
  createPlausibleClient,
} from '@vibes/api';
import { fetch as expoFetch } from 'expo/fetch';
import { Platform } from 'react-native';
import appConfig from '../../app.json';

const apiUrl = process.env.EXPO_PUBLIC_API_URL ?? 'https://zoff.me';

export const tvPlatform = 'android-tv';

export const tvAnalytics = createPlausibleClient({
  apiOrigin: apiUrl,
  fetcher: expoFetch,
  userAgent: `ZoffTV/${appConfig.expo.version} (Android TV ${Platform.Version})`,
});

export const tvApi = createApiClientWithBaseUrl(apiUrl, {
  fetcher: expoFetch,
});

export const tvApiV3 = createApiV3ClientWithBaseUrl(apiUrl, {
  fetcher: expoFetch,
});
