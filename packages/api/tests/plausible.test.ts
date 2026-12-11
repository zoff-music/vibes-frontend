import { expect, test, vi } from 'vitest';
import { createPlausibleClient } from '../src/plausible';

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
