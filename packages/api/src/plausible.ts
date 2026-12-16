import { safeWrap, safeWrapAsync } from '@vibes/shared/wrap';

import type { ApiFetch } from './fetchProvider';

export type PlausibleSurface =
  'admin' | 'cast' | 'desktop' | 'embed' | 'mobile' | 'remote' | 'tv' | 'web';

interface PageviewProperties {
  surface: PlausibleSurface;
  app_platform:
    | 'browser'
    | 'ios'
    | 'android'
    | 'android-tv'
    | 'tizen'
    | 'google-cast';
  app_version?: string;
  device_class?: 'phone' | 'tablet' | 'tv' | 'other';
  embed_context?: 'iframe' | 'standalone';
}

export interface PlausiblePageview extends PageviewProperties {
  path: string;
}

export interface PlausibleClient {
  trackPageview: (pageview: PlausiblePageview) => Promise<void>;
  trackPlayback: (pageview: PlausiblePageview) => Promise<void>;
}

interface PlausibleClientOptions {
  apiOrigin?: string;
  fetcher?: ApiFetch;
  userAgent?: string;
}

interface PlausibleEventBody {
  d: string;
  n: 'pageview' | 'Playback';
  i?: false;
  interactive?: false;
  p: PageviewProperties;
  u: string;
}

export function createPlausibleClient(
  options: PlausibleClientOptions = {},
): PlausibleClient {
  const fetcher = options.fetcher ?? fetch;

  async function send(
    name: PlausibleEventBody['n'],
    { path, ...properties }: PlausiblePageview,
  ) {
    if (analyticsDisabled()) return;
    const body: PlausibleEventBody = {
      d: plausibleDomain,
      n: name,
      // Direct collectors on CE 3.2.1 read i || interactive.
      ...(name === 'Playback' && { i: false, interactive: false }),
      p: properties,
      u: new URL(path, canonicalOrigin).toString(),
    };
    const headers = new Headers({
      'Content-Type': 'application/json',
    });

    if (options.userAgent) headers.set('User-Agent', options.userAgent);

    const endpoint =
      options.apiOrigin ||
      (typeof document !== 'undefined' &&
        window.location.origin === canonicalOrigin)
        ? new URL(
            '/api/v1/activities',
            options.apiOrigin ?? canonicalOrigin,
          ).toString()
        : plausibleEventUrl;
    const [requestError, request] = safeWrap(
      () =>
        new Request(endpoint, {
          body: JSON.stringify(body),
          headers,
          method: 'POST',
          credentials: 'omit',
        }),
    );

    if (requestError || !request) return;

    await safeWrapAsync(fetcher(request));
  }

  return {
    trackPageview: (pageview) => send('pageview', pageview),
    trackPlayback: (pageview) => send('Playback', pageview),
  };
}

export function getRoomAnalyticsPath(roomId: string) {
  return `/${encodeURIComponent(roomId.trim().toLowerCase())}`;
}

export function analyticsDisabled() {
  if (typeof document === 'undefined') return false;
  if (navigator.doNotTrack === '1') return true;
  if (
    'globalPrivacyControl' in navigator &&
    navigator.globalPrivacyControl === true
  )
    return true;
  const [, ignored] = safeWrap(() => localStorage.getItem('plausible_ignore'));
  return ignored === 'true';
}

export const plausibleClient = createPlausibleClient();

const canonicalOrigin = 'https://zoff.me';
const plausibleDomain = 'zoff.me';
const plausibleEventUrl = 'https://analytics.zoff.me/api/event';
