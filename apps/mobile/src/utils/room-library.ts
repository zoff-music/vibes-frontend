import type { PlaylistItem, RoomType } from '@vibes/models';
import { safeWrap } from '@vibes/shared';

export interface LibraryRoom {
  id: string;
  name: string;
  roomType: RoomType;
  visitedAt: number;
  favourite: boolean;
  admin: boolean;
}

export type LibraryTab = 'discover' | 'recent' | 'favourites' | 'mine';

export type RoomTypeFilter = 'ALL' | RoomType;

const maxStoredRooms = 24;

function isRoomType(value: unknown): value is RoomType {
  return value === 'MUSIC' || value === 'WATCH';
}

export function parseLibraryRooms(raw: string | null): LibraryRoom[] {
  if (!raw) return [];

  const [error, parsed] = safeWrap(() => JSON.parse(raw) as unknown);
  if (error || !Array.isArray(parsed)) return [];

  const rooms: LibraryRoom[] = [];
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
      favourite: Boolean(candidate.favourite),
      admin: Boolean(candidate.admin),
    });
  }

  return rooms.slice(0, maxStoredRooms);
}

export function rememberLibraryRoom(
  rooms: readonly LibraryRoom[],
  room: Pick<LibraryRoom, 'id' | 'name' | 'roomType'>,
  admin: boolean,
  now = Date.now(),
): LibraryRoom[] {
  const existing = rooms.find((entry) => entry.id === room.id);
  const next: LibraryRoom = {
    id: room.id,
    name: room.name,
    roomType: room.roomType,
    visitedAt: now,
    favourite: existing?.favourite ?? false,
    admin,
  };

  return [next, ...rooms.filter((entry) => entry.id !== room.id)].slice(
    0,
    maxStoredRooms,
  );
}

export function toggleFavouriteLibraryRoom(
  rooms: readonly LibraryRoom[],
  room: Pick<LibraryRoom, 'id' | 'name' | 'roomType'>,
): LibraryRoom[] {
  const existing = rooms.find((entry) => entry.id === room.id);
  if (existing) {
    return rooms.map((entry) =>
      entry.id === room.id
        ? {
            ...entry,
            name: room.name,
            roomType: room.roomType,
            favourite: !entry.favourite,
          }
        : entry,
    );
  }

  return [
    {
      id: room.id,
      name: room.name,
      roomType: room.roomType,
      visitedAt: 0,
      favourite: true,
      admin: false,
    },
    ...rooms,
  ].slice(0, maxStoredRooms);
}

export function forgetLibraryRoom(
  rooms: readonly LibraryRoom[],
  id: string,
): LibraryRoom[] {
  return rooms.filter((entry) => entry.id !== id);
}

export function formatRelativeVisit(
  visitedAt: number,
  now = Date.now(),
): string {
  if (!visitedAt) return 'Saved';

  const diffMinutes = Math.max(0, Math.round((now - visitedAt) / 60_000));
  if (diffMinutes < 1) return 'Just now';
  if (diffMinutes < 60) return `${diffMinutes}m ago`;

  const diffHours = Math.round(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;

  const diffDays = Math.round(diffHours / 24);
  return `${diffDays}d ago`;
}

export function filterQueueItems(
  items: readonly PlaylistItem[],
  query: string,
): PlaylistItem[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return [...items];

  return items.filter(
    (item) =>
      item.title.toLowerCase().includes(normalized) ||
      (item.publisher ?? '').toLowerCase().includes(normalized) ||
      (item.addedBy ?? '').toLowerCase().includes(normalized),
  );
}
