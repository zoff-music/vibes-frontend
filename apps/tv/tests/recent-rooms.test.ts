import assert from 'node:assert/strict';
import type { PlaylistItem } from '@vibes/models';
import { describe, test } from 'vitest';
import {
  formatTvNowPlaying,
  parseRecentTvRooms,
  rememberRecentTvRoom,
} from '../src/utils/recent-rooms';

describe('tv recent rooms helpers', () => {
  test('remembers rooms newest first and parses stored JSON safely', () => {
    const first = rememberRecentTvRoom(
      [],
      { id: 'electro', name: 'Electro', roomType: 'MUSIC' },
      100,
    );
    const second = rememberRecentTvRoom(
      first,
      { id: 'movies', name: 'Movies', roomType: 'WATCH' },
      200,
    );

    assert.equal(second[0]?.id, 'movies');
    assert.equal(second[1]?.id, 'electro');
    assert.deepEqual(parseRecentTvRooms('invalid'), []);
    assert.equal(parseRecentTvRooms(JSON.stringify(second)).length, 2);
  });

  test('formats now playing summary with live track or queue fallback', () => {
    const item: PlaylistItem = {
      id: 'track-1',
      sourceType: 'youtube',
      sourceId: 'xyz',
      title: 'Runway',
      publisher: 'HXVRMXN',
      thumbnailUrl: 'https://example.com/thumb.jpg',
      duration: 180,
      addedAt: '2026-12-10T00:00:00Z',
    };

    assert.equal(formatTvNowPlaying(item, 'MUSIC', 10), 'Runway · HXVRMXN');
    assert.equal(formatTvNowPlaying(null, 'MUSIC', 1), '1 song queued');
    assert.equal(formatTvNowPlaying(null, 'WATCH', 4), '4 videos queued');
  });
});
