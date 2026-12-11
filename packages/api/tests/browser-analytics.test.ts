import assert from 'node:assert/strict';
import { describe, test } from 'vitest';
import {
  buildDesktopAnalyticsProperties,
  transformBrowserAnalyticsRequest,
} from '../src/browserAnalytics';

describe('desktop browser analytics', () => {
  test('rewrites localhost URLs to canonical zoff.me origin for desktop windows', () => {
    const transformed = transformBrowserAnalyticsRequest(
      {
        n: 'pageview',
        u: 'http://localhost:3018/library?tab=discover',
        d: 'zoff.me',
        r: null,
      },
      { platform: 'darwin', version: '0.0.11', windowKind: 'main' },
    );

    assert.equal(transformed?.u, 'https://zoff.me/library?tab=discover');
    assert.deepEqual(
      buildDesktopAnalyticsProperties({
        platform: 'darwin',
        version: '0.0.11',
        windowKind: 'main',
      }),
      {
        surface: 'desktop',
        app_platform: 'tauri',
        app_version: '0.0.11',
        device_class: 'desktop',
        desktop_os: 'darwin',
        desktop_version: '0.0.11',
        desktop_window: 'main',
      },
    );
  });

  test('drops tray window events so menu bar popovers do not inflate pageviews', () => {
    const trayByKind = transformBrowserAnalyticsRequest(
      {
        n: 'pageview',
        u: 'http://localhost:3018/desktop/tray',
        d: 'zoff.me',
        r: null,
      },
      { platform: 'darwin', version: '0.0.11', windowKind: 'tray' },
    );
    const trayByPath = transformBrowserAnalyticsRequest(
      {
        n: 'pageview',
        u: 'http://127.0.0.1:3018/desktop/tray',
        d: 'zoff.me',
        r: null,
      },
      { platform: 'darwin', version: '0.0.11', windowKind: 'main' },
    );

    assert.equal(trayByKind, null);
    assert.equal(trayByPath, null);
  });

  test('passes regular web payloads through unchanged', () => {
    const payload = {
      n: 'pageview',
      u: 'https://zoff.me/electro',
      d: 'zoff.me',
      r: null,
    };
    assert.deepEqual(transformBrowserAnalyticsRequest(payload, null), payload);
  });
});
