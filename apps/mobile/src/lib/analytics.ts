import { createPlausibleClient } from '@vibes/api';
import { fetch as expoFetch } from 'expo/fetch';
import { Platform } from 'react-native';
import appConfig from '../../app.json';
import { apiUrl } from './api';

const nativeFetch = Platform.OS === 'ios' ? globalThis.fetch : expoFetch;

export const mobileAnalytics = createPlausibleClient({
  apiOrigin: apiUrl,
  fetcher: nativeFetch,
  userAgent: `ZoffMobile/${appConfig.expo.version} (${Platform.OS} ${Platform.Version})`,
});
