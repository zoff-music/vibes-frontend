import type { PublicRoomV3 } from '@vibes/models';
import { expect, it, vi } from 'vitest';
import { clientLoader } from './clientLoader';

const read = vi.hoisted(() => vi.fn());
vi.mock('@vibes/api', () => ({
  apiV3: {},
  createPublicRoomPageRequest: () => read,
}));

it.each([
  ['/?from=12', false],
  ['/resources/rooms?from=24', false],
  ['/resources/rooms?intent=prefetch&from=12', true],
] as const)(
  'limits %s to the first six public rooms',
  async (path, prefetch) => {
    const rooms = Array.from(
      { length: 12 },
      (_, index): PublicRoomV3 => ({
        id: String(index),
        name: `Room ${index}`,
        roomType: 'MUSIC',
        listenerCount: 40 - index,
        playlistItemCount: 3,
      }),
    );
    read.mockResolvedValueOnce([
      null,
      { rooms, total: 42, from: 0, to: 11, count: 12 },
    ]);
    const request = new Request(new URL(path, 'https://example.test'));
    const result = await clientLoader({
      request,
      signal: request.signal,
      params: {},
      reason: 'navigation',
      serverLoader: async () => {
        throw new Error('Unexpected server loader call');
      },
    });
    expect(read).toHaveBeenLastCalledWith(
      { live: false, from: 0, to: 5 },
      { signal: request.signal },
      prefetch,
    );
    expect(result.publicRooms).toEqual(rooms.slice(0, 6));
  },
);
