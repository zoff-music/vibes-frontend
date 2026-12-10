import type { PublicRoomV3 } from '@vibes/models';
import { describe, expect, test } from 'vitest';
import {
  describeRoomSuggestion,
  rankRoomSuggestions,
  roomSuggestionQuery,
} from '../src/utils/roomSuggestions';

const room = (id: string, extra: Partial<PublicRoomV3> = {}): PublicRoomV3 => ({
  id,
  name: id,
  roomType: 'MUSIC',
  listenerCount: 0,
  playlistItemCount: 10,
  ...extra,
});

describe('roomSuggestionQuery', () => {
  test('searches the link a typed name becomes', () => {
    expect(roomSuggestionQuery('  Work  Ambience ')).toBe('work-ambience');
    expect(roomSuggestionQuery('lo-fi_beats!')).toBe('lo-fi-beats');
    expect(roomSuggestionQuery('   ')).toBe('');
  });
});

describe('rankRoomSuggestions', () => {
  test('puts the exact room, then prefixes, then busy rooms first', () => {
    const rooms = [
      room('telebay-electro'),
      room('electronica', { listenerCount: 1 }),
      room('electro'),
      room('cool-elements', { isPlaying: true }),
    ];
    expect(rankRoomSuggestions(rooms, 'electro').map((r) => r.id)).toEqual([
      'electro',
      'electronica',
      'telebay-electro',
      'cool-elements',
    ]);
    expect(rankRoomSuggestions(rooms, 'ele', 2).map((r) => r.id)).toEqual([
      'electronica',
      'electro',
    ]);
  });

  test('suggests nothing for an empty query', () => {
    expect(rankRoomSuggestions([room('a')], '')).toEqual([]);
  });
});

test('describes a suggestion in one line', () => {
  expect(
    describeRoomSuggestion(
      room('memes', {
        roomType: 'WATCH',
        playlistItemCount: 3502,
        listenerCount: 2,
      }),
    ),
  ).toBe('Watch · 3,502 videos · 2 listening');
  expect(describeRoomSuggestion(room('one', { playlistItemCount: 1 }))).toBe(
    'Music · 1 song',
  );
});
