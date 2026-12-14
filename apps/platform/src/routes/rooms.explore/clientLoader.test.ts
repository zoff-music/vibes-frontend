import { beforeEach, expect, it, vi } from 'vitest';
import { updateNavigationHistory } from '../../utils/navigationHistory';
import { clientLoader } from './clientLoader';

const read = vi.hoisted(() => vi.fn());
vi.mock('@vibes/api', () => ({
  apiV3: {},
  createPublicRoomPageRequest: () => read,
  getRateLimitResponse: () => ({
    status: 429,
    headers: { 'Retry-After': '15' },
  }),
}));

const page = { rooms: [], from: 0, to: 0, total: 0, count: 0 };
function load(reason: 'navigation' | 'prefetch' | 'revalidation', query = '') {
  const request = new Request(`https://example.test/rooms/explore${query}`);
  return clientLoader({
    request,
    params: {},
    reason,
    signal: request.signal,
    serverLoader: async () => {
      throw new Error('Unexpected server loader call');
    },
  });
}

beforeEach(() => {
  read.mockReset().mockResolvedValue([null, page]);
  updateNavigationHistory('/');
});

it.each(['navigation', 'prefetch'] as const)(
  'opens the library without blocking on public rooms during %s',
  async (reason) => {
    const result = await load(reason);
    expect(read).toHaveBeenCalledOnce();
    expect(read).toHaveBeenCalledWith(
      expect.objectContaining({ from: 0, to: 11 }),
      { signal: expect.any(AbortSignal) },
      false,
    );
    expect(result).toHaveProperty('firstPage');
    if ('firstPage' in result)
      await expect(result.firstPage).resolves.toEqual(page);
  },
);

it('preserves the previous results while changing filters or refreshing', async () => {
  updateNavigationHistory('/rooms/explore');
  expect(await load('navigation', '?type=watch')).toMatchObject({
    result: page,
  });
  expect(await load('prefetch')).toMatchObject({ result: page });
  expect(await load('revalidation')).toMatchObject({ result: page });
});

it('keeps pagination redirects and retry headers intact', async () => {
  const redirect = await load('navigation', '?from=12');
  expect(redirect).toBeInstanceOf(Response);
  if (redirect instanceof Response)
    expect(redirect.headers.get('Location')).toBe('/rooms/explore');
  read.mockResolvedValueOnce([new Error('rate limit'), null]);
  expect(await load('revalidation')).toMatchObject({
    init: { status: 429, headers: { 'Retry-After': '15' } },
  });
});
