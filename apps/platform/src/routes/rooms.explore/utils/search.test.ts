import { describe, expect, it } from 'vitest';
import { readRoomBrowserSearch, roomBrowserUrl } from './search';

describe('room browser filters', () => {
  it.each([
    ['', undefined],
    ['?type=all', undefined],
    ['?type=music', 'MUSIC'],
    ['?type=watch', 'WATCH'],
    ['?type=invalid', undefined],
  ])('reads %s without excluding rooms by default', (query, roomType) => {
    const search = readRoomBrowserSearch(
      new Request(`https://zoff.me/rooms/explore${query}`),
    );
    expect(search.roomType).toBe(roomType);
    expect(search.live).toBe(false);
  });

  it('keeps old live-only links working', () => {
    const search = readRoomBrowserSearch(
      new Request('https://zoff.me/rooms/explore?live=true'),
    );
    expect(search.live).toBe(true);
    expect(roomBrowserUrl({ ...search, from: 0 })).toBe(
      '/rooms/explore?live=true',
    );
  });

  it.each(['MUSIC', 'WATCH', undefined] as const)(
    'keeps %s and search filters through pagination',
    (roomType) => {
      const search = { roomType, q: 'night radio', live: false, from: 0 };
      const url = roomBrowserUrl(search);
      expect(
        readRoomBrowserSearch(new Request(`https://zoff.me${url}`)),
      ).toEqual(search);
    },
  );
});
