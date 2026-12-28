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

export interface PlausibleEventBody {
  d: string;
  n: 'pageview' | 'Playback';
  i?: false;
  interactive?: false;
  p: PageviewProperties;
  u: string;
}

export type ActivityIntent = 'trackPageview' | 'trackPlayback';
