import {
  init,
  type PlausibleRequestPayload,
} from '@plausible-analytics/tracker';
import { safeWrap } from '@vibes/shared/wrap';

import { analyticsDisabled } from './plausible';

export type DesktopAnalyticsWindowKind = 'main' | 'floating' | 'tray';

export interface BrowserAnalyticsDesktopContext {
  platform: string;
  version: string;
  windowKind?: DesktopAnalyticsWindowKind;
}

export interface BrowserAnalyticsOptions {
  surface?: 'web' | 'admin';
  desktop?: BrowserAnalyticsDesktopContext | null;
}

const canonicalOrigin = 'https://zoff.me';

export function buildDesktopAnalyticsProperties(
  desktop: BrowserAnalyticsDesktopContext,
): Record<string, string> {
  return {
    surface: 'desktop',
    app_platform: 'tauri',
    device_class: 'desktop',
    app_version: desktop.version,
    desktop_os: desktop.platform,
    desktop_version: desktop.version,
    ...(desktop.windowKind && { desktop_window: desktop.windowKind }),
  };
}

export function transformBrowserAnalyticsRequest(
  payload: PlausibleRequestPayload,
  desktop?: BrowserAnalyticsDesktopContext | null,
): PlausibleRequestPayload | null {
  if (analyticsDisabled()) return null;
  if (!desktop) return payload;
  if (desktop.windowKind === 'tray') return null;

  const [urlError, parsed] = safeWrap(() => new URL(payload.u));
  if (urlError || !parsed) return null;
  if (parsed.pathname.startsWith('/desktop/tray')) return null;

  const canonicalUrl =
    parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1'
      ? `${canonicalOrigin}${parsed.pathname}${parsed.search}${parsed.hash}`
      : payload.u;

  return {
    ...payload,
    u: canonicalUrl,
  };
}

export function initializeBrowserAnalytics(
  options: BrowserAnalyticsOptions = {},
) {
  const desktop = options.desktop ?? null;
  if (typeof window === 'undefined' || analyticsDisabled()) return;
  if (desktop?.windowKind === 'tray') return;
  if (desktop && window.location.pathname.startsWith('/desktop/tray')) return;

  const initialize = () => {
    if (analyticsDisabled()) return;
    safeWrap(() =>
      init({
        domain: 'zoff.me',
        endpoint: '/api/v1/activities',
        outboundLinks: true,
        customProperties: desktop
          ? buildDesktopAnalyticsProperties(desktop)
          : { surface: options.surface ?? 'web', app_platform: 'browser' },
        captureOnLocalhost: Boolean(desktop),
        transformRequest: (payload) =>
          transformBrowserAnalyticsRequest(payload, desktop),
      }),
    );
  };

  // Keep tracker layout reads after load and a paint opportunity, as before.
  const schedule = () => {
    requestAnimationFrame(() => requestAnimationFrame(initialize));
  };

  if (document.readyState === 'complete') {
    schedule();
    return;
  }
  window.addEventListener('load', schedule, { once: true });
}
