import type { PublicRoomV3, RoomType } from '@vibes/models';
import { PUBLIC_ROOM_PAGE_SIZE, ROOM_PREVIEW_LIMIT } from '../constants';
import {
  ROOM_HISTORY_COOKIE,
  ROOM_LIBRARY_COOKIE,
  ROOM_LIBRARY_COOKIE_LENGTH,
} from '../constants/roomDiscovery';
import type { LibraryRoom } from '../stores/roomLibraryStore';
import { safeWrap } from '../wrap';
import { readRecentRooms } from './recentRooms';
import type { RoomDiscoveryTab } from './roomDiscovery';

export interface SavedRoom extends Omit<LibraryRoom, 'visitedAt'> {
  recent: boolean;
}

type SavedTab = Exclude<RoomDiscoveryTab, 'public'>;
type RoomCounts = Record<SavedTab, number>;

interface RoomLibraryIndex {
  entries: SavedRoom[];
  totals?: Record<RoomType, RoomCounts>;
  legacy?: boolean;
}

export interface RoomLibrarySnapshot {
  from: number;
  entries: SavedRoom[];
  counts: RoomCounts;
  rooms: PublicRoomV3[];
  failed: boolean;
}

export function savedRooms(rooms: LibraryRoom[]): SavedRoom[] {
  return rooms
    .filter(
      (room) =>
        validId(room.id) &&
        (room.visitedAt > 0 || room.favourite || room.admin),
    )
    .map(({ visitedAt, ...room }) => ({ ...room, recent: visitedAt > 0 }));
}

function roomLists(entries: SavedRoom[]) {
  return {
    recent: entries.filter((entry) => entry.recent),
    favourites: entries.filter((entry) => entry.favourite),
    mine: entries.filter((entry) => entry.admin),
  };
}

interface RoomPageOptions {
  tab: RoomDiscoveryTab;
  roomType?: RoomType | undefined;
  query?: string;
  from?: number;
  preview?: boolean;
  publicRooms?: PublicRoomV3[] | null | undefined;
}

export function roomLibraryPage(
  index: RoomLibraryIndex,
  {
    tab,
    roomType,
    query = '',
    from = 0,
    preview,
    publicRooms,
  }: RoomPageOptions,
) {
  const entries = roomType
    ? index.entries.filter((room) => room.roomType === roomType)
    : index.entries;
  const lists = roomLists(entries);
  const counts = {
    recent: lists.recent.length,
    favourites: lists.favourites.length,
    mine: lists.mine.length,
  };
  const totals = index.totals;
  if (totals) {
    for (const key of ['recent', 'favourites', 'mine'] as const) {
      counts[key] = roomType
        ? totals[roomType][key]
        : totals.MUSIC[key] + totals.WATCH[key];
    }
  }

  if (tab === 'public') {
    const visible = new Set(publicRooms?.map((room) => room.id));
    return {
      counts,
      entries: entries.filter((room) => visible.has(room.id)),
      from: 0,
      total: 0,
    };
  }

  const matches = query
    ? lists[tab].filter((room) => room.name.toLowerCase().includes(query))
    : lists[tab];
  const total = query ? matches.length : counts[tab];
  if (preview)
    return {
      counts,
      entries: matches.slice(0, ROOM_PREVIEW_LIMIT),
      from: 0,
      total,
    };
  const lastPage = Math.max(0, Math.ceil(total / PUBLIC_ROOM_PAGE_SIZE) - 1);
  const start = Math.min(from, lastPage * PUBLIC_ROOM_PAGE_SIZE);
  return {
    counts,
    entries: matches.slice(start, start + PUBLIC_ROOM_PAGE_SIZE),
    from: start,
    total,
  };
}

function validId(id: string) {
  return (
    typeof id === 'string' &&
    id.length > 0 &&
    id.length <= 799 &&
    id.trim() === id &&
    !id.includes(',') &&
    !/[\uD800-\uDFFF]/u.test(id)
  );
}

export function libraryCookie() {
  if (typeof document === 'undefined') return '';
  return safeWrap(() => document.cookie)[1] ?? '';
}

export function readRoomLibrary(cookie: string): RoomLibraryIndex {
  const value = cookie
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${ROOM_LIBRARY_COOKIE}=`))
    ?.slice(ROOM_LIBRARY_COOKIE.length + 1);

  // Browsers visiting for the first time after the upgrade have only history.
  if (value === undefined) {
    const entries = (['MUSIC', 'WATCH'] as const).flatMap((roomType) =>
      readRecentRooms(cookie, roomType)
        .filter(({ id }) => validId(id))
        .map((room) => ({
          ...room,
          roomType,
          recent: true,
          favourite: false,
          admin: false,
        })),
    );
    return { entries, legacy: true };
  }
  if (value.length > ROOM_LIBRARY_COOKIE_LENGTH) return { entries: [] };

  const entries = new Map<string, SavedRoom>();
  // For libraries larger than the cookie, keep the true pager and tab counts.
  const parts = value.split('|');
  const suffix = parts.at(-1);
  const counts = suffix?.startsWith('+')
    ? suffix.slice(1).split('.').map(Number)
    : [];
  const totals =
    counts.length === 6 &&
    counts.every(
      (count) =>
        Number.isSafeInteger(count) && count >= 0 && count <= 2147483647,
    )
      ? {
          MUSIC: {
            recent: counts[0] ?? 0,
            favourites: counts[1] ?? 0,
            mine: counts[2] ?? 0,
          },
          WATCH: {
            recent: counts[3] ?? 0,
            favourites: counts[4] ?? 0,
            mine: counts[5] ?? 0,
          },
        }
      : undefined;
  for (const item of parts) {
    const [flags, encoded] = item.split(':');
    if (!flags || flags === 'w' || !encoded || !/^w?r?f?a?$/.test(flags))
      continue;
    const [error, id] = safeWrap(() => decodeURIComponent(encoded));
    if (error || !id || !validId(id) || entries.has(id)) continue;
    entries.set(id, {
      id,
      name: id,
      roomType: flags.includes('w') ? 'WATCH' : 'MUSIC',
      recent: flags.includes('r'),
      favourite: flags.includes('f'),
      admin: flags.includes('a'),
    });
  }
  return {
    entries: [...entries.values()],
    ...(totals && { totals }),
  };
}

// Keep the first page of each list ahead of long visit histories, then restore
// library order. These flags are display hints only. Room access is server-owned.
export function saveRoomLibrary(rooms: LibraryRoom[]) {
  if (typeof document === 'undefined') return;
  const entries = savedRooms(rooms);
  const priority = new Set<SavedRoom>();
  const counts: number[] = [];
  for (const type of ['MUSIC', 'WATCH'] as const) {
    const lists = roomLists(entries.filter((room) => room.roomType === type));
    for (const list of Object.values(lists)) {
      counts.push(list.length);
      for (const room of list.slice(0, PUBLIC_ROOM_PAGE_SIZE))
        priority.add(room);
    }
  }
  const suffix = `+${counts.join('.')}`;
  const encoded = new Map<SavedRoom, string>();
  let remaining = ROOM_LIBRARY_COOKIE_LENGTH - suffix.length - 1;
  // Keep the first page available for each type and the combined list.
  for (const room of [
    ...entries.filter((entry) => priority.has(entry)),
    ...entries,
  ]) {
    if (encoded.has(room)) continue;
    const flags =
      (room.roomType === 'WATCH' ? 'w' : '') +
      (room.recent ? 'r' : '') +
      (room.favourite ? 'f' : '') +
      (room.admin ? 'a' : '');
    const item = `${flags}:${encodeURIComponent(room.id)}`;
    if (item.length > remaining) continue;
    encoded.set(room, item);
    remaining -= item.length + 1;
  }
  const items = entries.flatMap((room) => encoded.get(room) ?? []);
  if (encoded.size < entries.length) items.push(suffix);
  const value = items.join('|');
  safeWrap(() => {
    // biome-ignore lint/suspicious/noDocumentCookie: SSR needs the updated library on the very next navigation.
    document.cookie = `${ROOM_LIBRARY_COOKIE}=${value}; Path=/; Max-Age=31536000; SameSite=Lax${location.protocol === 'https:' ? '; Secure' : ''}`;
    // Retire the two larger history cookies only after the new index is stored.
    const cookie = document.cookie;
    if (!cookie.includes(`${ROOM_LIBRARY_COOKIE}=`)) return;
    for (const type of ['music', 'watch']) {
      const name = `${ROOM_HISTORY_COOKIE}-${type}`;
      if (!cookie.includes(`${name}=`)) continue;
      // biome-ignore lint/suspicious/noDocumentCookie: remove the old history in the same synchronous migration.
      document.cookie = `${name}=; Path=/; Max-Age=0; SameSite=Lax`;
    }
  });
}
