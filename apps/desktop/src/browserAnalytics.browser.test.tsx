import {
  initializeBrowserAnalytics,
  trackBrowserPlayback,
} from '@vibes/api/browserAnalytics';
import { afterEach, expect, it, vi } from 'vitest';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  localStorage.removeItem('plausible_ignore');
});

it('uses the real tracker, preserving desktop metadata and respecting opt-outs during playback', async () => {
  const requests = vi
    .spyOn(window, 'fetch')
    .mockResolvedValue(new Response(null, { status: 202 }));
  initializeBrowserAnalytics({
    desktop: { platform: 'darwin', version: '1.2', windowKind: 'floating' },
  });
  await expect.poll(() => requests.mock.calls.length).toBeGreaterThan(0);
  requests.mockClear();
  trackBrowserPlayback(' Test Room ');
  expect(requests).toHaveBeenCalledOnce();
  const [endpoint, init] = requests.mock.calls[0]!;
  expect(endpoint).toBe('/api/v1/activities');
  expect(await new Response(init?.body).json()).toMatchObject({
    n: 'Playback',
    d: 'zoff.me',
    u: 'https://zoff.me/test%20room',
    i: false,
    p: {
      surface: 'desktop',
      app_platform: 'tauri',
      desktop_window: 'floating',
      app_version: '1.2',
    },
  });
  vi.stubGlobal('navigator', { doNotTrack: '1' });
  trackBrowserPlayback('room');
  vi.stubGlobal('navigator', { globalPrivacyControl: true });
  trackBrowserPlayback('room');
  vi.unstubAllGlobals();
  localStorage.setItem('plausible_ignore', 'true');
  trackBrowserPlayback('room');
  localStorage.removeItem('plausible_ignore');
  expect(requests).toHaveBeenCalledOnce();
});
