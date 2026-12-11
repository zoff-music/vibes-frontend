import { expect, test } from 'vitest';
import { formatRoomQueueCount, splitRoomSections } from './room';

const rooms = [8, 0, 4, 2, 1, undefined].map((listenerCount, id) => ({
  id,
  listenerCount,
}));

test('Discover promotes three live rooms once and preserves each section’s order', () => {
  const { featured, remaining } = splitRoomSections(rooms, true);
  expect(featured.map((room) => room.id)).toEqual([0, 2, 3]);
  expect(remaining.map((room) => room.id)).toEqual([1, 4, 5]);
});

test('search and saved views keep a single list', () => {
  expect(splitRoomSections(rooms, false)).toEqual({
    featured: [],
    remaining: rooms,
  });
});

test('rooms without an audience stay in the list', () => {
  const quiet = [{ listenerCount: 0 }, {}];
  expect(splitRoomSections(quiet, true)).toEqual({
    featured: [],
    remaining: quiet,
  });
});

test('room queue counts follow the room type and quantity', () => {
  expect(formatRoomQueueCount('MUSIC', 1)).toBe('1 song');
  expect(formatRoomQueueCount('WATCH', 1)).toBe('1 video');
  expect(formatRoomQueueCount('MUSIC', 0)).toBe('0 songs');
  expect(formatRoomQueueCount('WATCH', 3)).toBe('3 videos');
});
