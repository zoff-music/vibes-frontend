import { expect, it, vi } from 'vitest';
import { clientLoader } from './clientLoader';

vi.mock('@vibes/api', () => ({
  getProviders: async () => [null, ['youtube']],
}));
vi.mock('../resources.rooms/clientLoader', () => ({
  clientLoader: async () => ({
    tab: 'public',
    publicPage: { rooms: [], from: 0, to: 0, total: 0, count: 0 },
    library: {
      from: 0,
      entries: [],
      counts: { recent: 0, favourites: 0, mine: 0 },
      rooms: [],
      failed: false,
    },
  }),
}));

const load = (reason: 'navigation' | 'prefetch' | 'revalidation') => {
  const request = new Request('https://example.test/');
  return clientLoader({
    request,
    signal: request.signal,
    params: {},
    reason,
    serverLoader: async () => {
      throw new Error('Unexpected server loader call');
    },
  });
};

it.each(['navigation', 'prefetch'] as const)(
  'defers optional homepage data during %s',
  async (reason) => {
    const { data } = await load(reason);
    await expect(data.roomDiscovery).resolves.toMatchObject({ tab: 'public' });
    await expect(data.providers).resolves.toEqual(['youtube']);
  },
);

it('returns resolved results on refresh to keep the existing list visible', async () => {
  const { data } = await load('revalidation');
  expect(data.roomDiscovery).toMatchObject({ tab: 'public' });
  expect(data.providers).toEqual(['youtube']);
});
