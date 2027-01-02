import { afterEach, expect, it, vi } from 'vitest';
import { loader } from './loader';

function load(query = '') {
  const request = new Request(`https://example.test/admin/analytics${query}`, {
    headers: { Cookie: 'session=fixture' },
  });
  return loader({ request, signal: request.signal, params: {} });
}

afterEach(() => vi.unstubAllGlobals());

it.each([
  ['', '7-0', '0'],
  ['?period=7-1', '7-1', '1'],
])(
  'includes today by default and respects full weeks (%s)',
  async (query, period, offset) => {
    const calls: URL[] = [];
    vi.stubGlobal('fetch', async (input: RequestInfo | URL) => {
      calls.push(new URL(new Request(input).url));
      return Response.json([]);
    });
    expect(await load(query)).toMatchObject({ period });
    expect(Object.fromEntries(calls[0].searchParams)).toEqual({
      days: '7',
      offset,
    });
  },
);

it('sends the admin session and only selected filters to the reporting endpoint', async () => {
  const calls: Request[] = [];
  vi.stubGlobal(
    'fetch',
    async (input: RequestInfo | URL, init?: RequestInit) => {
      calls.push(new Request(input, init));
      return Response.json([]);
    },
  );
  const result = await load('?period=7-8&source=google&entry=listening');
  expect(result).toMatchObject({ period: '7-8', groups: [] });
  expect(calls).toHaveLength(1);
  const url = new URL(calls[0].url);
  expect(url.pathname).toBe('/api/v1/admin/measurements');
  expect(Object.fromEntries(url.searchParams)).toEqual({
    days: '7',
    offset: '8',
    source: 'google',
    entry: 'listening',
  });
  expect(calls[0].headers.get('cookie')).toBe('session=fixture');
});

it.each([401, 403])(
  'redirects to sign in when denied with %i',
  async (status) => {
    vi.stubGlobal('fetch', async () => new Response(null, { status }));
    const response = await load();
    expect(response).toBeInstanceOf(Response);
    if (response instanceof Response)
      expect(response.headers.get('location')).toBe('/admin/login');
  },
);

it.each([
  '?period=999-1',
  '?entry=private',
  '?source=unrecognized',
  '?device=other',
])('rejects invalid dimensions %s', async (query) => {
  await expect(load(query)).rejects.toMatchObject({ status: 400 });
});
