import {
  createApiClientWithBaseUrl,
  createApiV3ClientWithBaseUrl,
  plausibleClient,
} from '@vibes/api';

const apiUrl =
  import.meta.env.VITE_API_URL ??
  (import.meta.env.DEV ? window.location.origin : 'https://zoff.me');

export const tvAnalytics = plausibleClient;
export const tvPlatform = 'tizen';
export const tvApi = createApiClientWithBaseUrl(apiUrl);

export const tvApiV3 = createApiV3ClientWithBaseUrl(apiUrl);
