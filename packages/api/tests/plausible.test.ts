import { expect, test, vi } from 'vitest';
import { createPlausibleClient, getRoomAnalyticsPath } from '../src/plausible';

test('sends native pageviews and device properties through the configured activities proxy', async () => {
  const fetcher = vi.fn(
    async (_request: Request) => new Response(null, { status: 202 }),
  );
  const client = createPlausibleClient({
    apiOrigin: 'https://api.example.test',
    userAgent: 'ZoffMobile/1.0',
    fetcher,
  });
  await client.trackPageview({
    path: '/music',
    surface: 'mobile',
    app_platform: 'ios',
    app_version: '1.0',
    device_class: 'tablet',
  });
  expect(fetcher).toHaveBeenCalledTimes(1);
  const [request] = fetcher.mock.calls[0];
  expect(request.url).toBe('https://api.example.test/api/v1/activities');
  expect(request.credentials).toBe('omit');
  expect(request.headers.get('User-Agent')).toBe('ZoffMobile/1.0');
  expect(await request.json()).toEqual({
    n: 'pageview',
    d: 'zoff.me',
    u: 'https://zoff.me/music',
    p: {
      surface: 'mobile',
      app_platform: 'ios',
      app_version: '1.0',
      device_class: 'tablet',
    },
  });
});

test.each([
  {
    label: 'native proxy',
    options: { apiOrigin: 'https://api.example.test', userAgent: 'ZoffTV/1' },
    endpoint: 'https://api.example.test/api/v1/activities',
    platform: 'android-tv',
  },
  {
    label: 'direct collector',
    options: {},
    endpoint: 'https://analytics.zoff.me/api/event',
    platform: 'tizen',
  },
] as const)(
  'sends non-interactive playback with pageview properties via $label',
  async ({ options, endpoint, platform }) => {
    const fetcher = vi.fn(
      async (_request: Request) => new Response(null, { status: 202 }),
    );
    const client = createPlausibleClient({ ...options, fetcher });
    const pageview = {
      path: getRoomAnalyticsPath(' Live / Test '),
      surface: 'tv',
      app_platform: platform,
      app_version: '1',
      device_class: 'tv',
    } as const;
    await client.trackPageview(pageview);
    await client.trackPlayback(pageview);
    expect(fetcher).toHaveBeenCalledTimes(2);
    const [first] = fetcher.mock.calls[0];
    const [request] = fetcher.mock.calls[1];
    expect(request.url).toBe(endpoint);
    expect(request.method).toBe('POST');
    expect(request.credentials).toBe('omit');
    expect(request.headers.get('User-Agent')).toBe(
      first.headers.get('User-Agent'),
    );
    const body = await request.json();
    expect(body).toEqual({
      ...(await first.json()),
      n: 'Playback',
      i: false,
      interactive: false,
    });
    expect(body.u).toBe('https://zoff.me/live%20%2F%20test');
    expect(body.p).toEqual({
      surface: 'tv',
      app_platform: platform,
      app_version: '1',
      device_class: 'tv',
    });
  },
);
