import type { PlaylistItem, RoomType } from '@vibes/models';
import { safeWrap } from '@vibes/shared';
import { getRoomLabels } from '@vibes/ui/shared';

export type TvRoomTypeFilter = 'ALL' | RoomType;

export interface RecentTvRoom {
  id: string;
  name: string;
  roomType: RoomType;
  visitedAt: number;
}

const maxRecentRooms = 12;

function isRoomType(value: unknown): value is RoomType {
  return value === 'MUSIC' || value === 'WATCH';
}

export function parseRecentTvRooms(raw: string | null): RecentTvRoom[] {
  if (!raw) return [];

  const [error, parsed] = safeWrap(() => JSON.parse(raw) as unknown);
  if (error || !Array.isArray(parsed)) return [];

  const rooms: RecentTvRoom[] = [];
  for (const entry of parsed) {
    if (!entry || typeof entry !== 'object') continue;
    const candidate = entry as Record<string, unknown>;
    if (
      typeof candidate.id !== 'string' ||
      !candidate.id ||
      typeof candidate.name !== 'string' ||
      !candidate.name ||
      !isRoomType(candidate.roomType)
    ) {
      continue;
    }

    rooms.push({
      id: candidate.id,
      name: candidate.name,
      roomType: candidate.roomType,
      visitedAt:
        typeof candidate.visitedAt === 'number' &&
        Number.isFinite(candidate.visitedAt)
          ? candidate.visitedAt
          : 0,
    });
  }

  return rooms.slice(0, maxRecentRooms);
}

export function rememberRecentTvRoom(
  rooms: readonly RecentTvRoom[],
  room: Pick<RecentTvRoom, 'id' | 'name' | 'roomType'>,
  now = Date.now(),
): RecentTvRoom[] {
  const next: RecentTvRoom = {
    id: room.id,
    name: room.name,
    roomType: room.roomType,
    visitedAt: now,
  };

  return [next, ...rooms.filter((entry) => entry.id !== room.id)].slice(
    0,
    maxRecentRooms,
  );
}

export function formatTvNowPlaying(
  item: PlaylistItem | null,
  roomType: RoomType,
  playlistItemCount?: number,
): string {
  if (item) {
    return item.publisher ? `${item.title} · ${item.publisher}` : item.title;
  }

  const labels = getRoomLabels(roomType);
  if (playlistItemCount !== undefined) {
    return `${playlistItemCount} ${playlistItemCount === 1 ? labels.item : labels.items} queued`;
  }

  return roomType === 'WATCH' ? 'Watch room' : 'Music room';
}
