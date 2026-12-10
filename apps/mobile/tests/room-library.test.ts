import assert from 'node:assert/strict';
import type { PlaylistItem } from '@vibes/models';
import { describe, test } from 'vitest';
import {
  filterQueueItems,
  forgetLibraryRoom,
  formatRelativeVisit,
  parseLibraryRooms,
  rememberLibraryRoom,
  toggleFavouriteLibraryRoom,
} from '../src/utils/room-library';

describe('mobile room library helpers', () => {
  test('remembers rooms newest first while preserving favourite flag', () => {
    const initial = toggleFavouriteLibraryRoom([], {
      id: 'electro',
      name: 'Electro',
      roomType: 'MUSIC',
    });
    const updated = rememberLibraryRoom(
      initial,
      { id: 'electro', name: 'Electro', roomType: 'MUSIC' },
      true,
      1000,
    );
    const second = rememberLibraryRoom(
      updated,
      { id: 'cinema', name: 'Cinema', roomType: 'WATCH' },
      false,
      2000,
    );

    assert.equal(second.length, 2);
    assert.equal(second[0]?.id, 'cinema');
    assert.equal(second[1]?.id, 'electro');
    assert.equal(second[1]?.favourite, true);
    assert.equal(second[1]?.admin, true);
    assert.equal(forgetLibraryRoom(second, 'cinema').length, 1);
  });

  test('parses valid serialized rooms and ignores invalid payloads', () => {
    assert.deepEqual(parseLibraryRooms(null), []);
    assert.deepEqual(parseLibraryRooms('{bad json'), []);
    const parsed = parseLibraryRooms(
      JSON.stringify([
        {
          id: 'lofi',
          name: 'Lofi',
          roomType: 'MUSIC',
          visitedAt: 500,
          favourite: true,
          admin: false,
        },
        { id: '', name: 'Broken', roomType: 'MUSIC' },
      ]),
    );
    assert.equal(parsed.length, 1);
    assert.equal(parsed[0]?.id, 'lofi');
  });

  test('formats relative visits and filters queue items', () => {
    assert.equal(formatRelativeVisit(0, 60_000), 'Saved');
    assert.equal(formatRelativeVisit(100_000, 110_000), 'Just now');
    assert.equal(formatRelativeVisit(100_000, 400_000), '5m ago');

    const items: PlaylistItem[] = [
      {
        id: '1',
        sourceType: 'youtube',
        sourceId: 'abc',
        title: 'Midnight City',
        publisher: 'M83',
        thumbnailUrl: 'https://img.youtube.com/vi/abc/hqdefault.jpg',
        duration: 243,
        addedAt: '2026-12-10T00:00:00Z',
        addedBy: 'Kasper',
      },
      {
        id: '2',
        sourceType: 'soundcloud',
        sourceId: 'def',
        title: 'Sunset Drive',
        publisher: 'Kavinsky',
        thumbnailUrl: 'https://example.com/2.jpg',
        duration: 200,
        addedAt: '2026-12-10T00:00:00Z',
        addedBy: 'Alex',
      },
    ];

    assert.equal(filterQueueItems(items, '').length, 2);
    assert.equal(filterQueueItems(items, 'm83')[0]?.id, '1');
    assert.equal(filterQueueItems(items, 'alex')[0]?.id, '2');
  });
});
