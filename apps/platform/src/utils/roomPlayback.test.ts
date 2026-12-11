import { expect, it } from 'vitest';
import { type RoomPlayback, visibleRoomPlaybacks } from './roomPlayback';

const paused: RoomPlayback = {
  receivedAt: 1,
  playback: {
    currentPlaylistItem: null,
    isPlaying: false,
    positionMs: 0,
    updatedAt: '2026-12-11T00:00:00Z',
    serverTimeMs: 1,
  },
};

it('drops offscreen rooms even when an old response arrives after scrolling', () => {
  const old = { a: paused, b: paused };
  const first = visibleRoomPlaybacks(['a', 'b'], old, new Map());
  const next = visibleRoomPlaybacks(['b', 'c'], old, first);
  expect([...next.keys()]).toEqual(['b']);
  expect(visibleRoomPlaybacks(['b', 'c'], old, next)).toBe(next);
  const fresh = visibleRoomPlaybacks(['b', 'c'], { c: paused }, next);
  expect([...fresh.keys()]).toEqual(['b', 'c']);
  expect(visibleRoomPlaybacks([], undefined, fresh).size).toBe(0);
});

it('treats room names as keys and reuses unchanged playback rows', () => {
  const ids = ['constructor'];
  const first = visibleRoomPlaybacks(ids, {}, new Map());
  expect(first.size).toBe(0);
  const second = visibleRoomPlaybacks(ids, { constructor: paused }, first);
  const refreshed = visibleRoomPlaybacks(
    ids,
    { constructor: { ...paused, receivedAt: 2 } },
    second,
  );
  expect(refreshed).toBe(second);
  expect(refreshed.get('constructor')).toBe(paused);
});
