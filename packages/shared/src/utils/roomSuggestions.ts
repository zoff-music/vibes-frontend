import type { PublicRoomV3 } from '@vibes/models';

/** Wait this long after the last keystroke before searching public rooms. */
export const ROOM_SUGGESTION_DELAY_MS = 160;

/** At most this many public rooms are suggested under a room name field. */
export const ROOM_SUGGESTION_LIMIT = 5;

/**
 * Public rooms are searched by link name, so a typed name is searched the way it
 * would become a link: lower case, with spaces as hyphens.
 */
export function roomSuggestionQuery(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N} _-]/gu, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 100);
}

function matchRank(room: PublicRoomV3, query: string) {
  const id = room.id.toLowerCase();
  if (id === query) return 0;
  if (id.startsWith(query)) return 1;
  if (id.split('-').some((word) => word.startsWith(query))) return 2;
  return 3;
}

/**
 * Orders matching public rooms: the exact room first, then names that start with
 * the query, then rooms that are playing and have listeners.
 */
export function rankRoomSuggestions(
  rooms: readonly PublicRoomV3[],
  query: string,
  limit = ROOM_SUGGESTION_LIMIT,
): PublicRoomV3[] {
  if (!query) return [];
  return rooms
    .map((room, index) => ({ room, index, rank: matchRank(room, query) }))
    .sort(
      (a, b) =>
        a.rank - b.rank ||
        Number(Boolean(b.room.isPlaying)) - Number(Boolean(a.room.isPlaying)) ||
        b.room.listenerCount - a.room.listenerCount ||
        a.index - b.index,
    )
    .slice(0, limit)
    .map((entry) => entry.room);
}

/** One line under a suggested room, e.g. "Music · 491 songs · 2 listening". */
export function describeRoomSuggestion(room: PublicRoomV3): string {
  const watch = room.roomType === 'WATCH';
  const count = room.playlistItemCount;
  const items = `${count.toLocaleString('en-US')} ${watch ? 'video' : 'song'}${count === 1 ? '' : 's'}`;
  const parts = [watch ? 'Watch' : 'Music', items];
  if (room.listenerCount > 0) parts.push(`${room.listenerCount} listening`);
  return parts.join(' · ');
}
