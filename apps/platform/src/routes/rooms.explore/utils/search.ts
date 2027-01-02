import type { PublicRoomResultV3, RoomType } from '@vibes/models';
import { PUBLIC_ROOM_PAGE_SIZE } from '@vibes/shared/constants';
import {
  type RoomDiscoveryTab,
  type RoomLibrarySnapshot,
  roomPageOffset,
} from '@vibes/shared/room-library';
import { roomTabPreference } from '../../../utils/roomDiscovery';

export interface RoomBrowserSearch {
  roomType: RoomType | undefined;
  q: string;
  live: boolean;
  from: number;
}

export interface RoomBrowserLoaderData {
  result: PublicRoomResultV3 | null;
  firstPage?: Promise<PublicRoomResultV3 | null>;
  search: RoomBrowserSearch;
  library?: RoomLibrarySnapshot;
  tab?: RoomDiscoveryTab;
}

export function roomBrowserTab(
  cookie: string,
  search: RoomBrowserSearch,
): RoomDiscoveryTab {
  if (search.q || search.live || search.from) return 'public';
  // Music and Watch are filters on the same Explore library.
  return (
    roomTabPreference(cookie, 'EXPLORE') ??
    roomTabPreference(cookie, search.roomType ?? 'MUSIC') ??
    'public'
  );
}

export function readRoomBrowserSearch(request: Request): RoomBrowserSearch {
  const url = new URL(request.url);
  return {
    roomType:
      url.searchParams.get('type') === 'watch'
        ? 'WATCH'
        : url.searchParams.get('type') === 'music'
          ? 'MUSIC'
          : undefined,
    q: (url.searchParams.get('q') ?? '').trim().slice(0, 100),
    // Every public room, most people first. `live=true` keeps old links working.
    live: url.searchParams.get('live') === 'true',
    from: roomPageOffset(url.searchParams.get('from')),
  };
}

export function publicRoomSearch({
  q,
  roomType,
  live,
  from,
}: RoomBrowserSearch) {
  return { q, roomType, live, from, to: from + PUBLIC_ROOM_PAGE_SIZE - 1 };
}

export function roomBrowserRedirect(
  result: PublicRoomResultV3,
  search: RoomBrowserSearch,
): string | null {
  if (search.from === 0 || search.from < result.total) return null;

  const lastPage = Math.max(
    0,
    Math.ceil(result.total / PUBLIC_ROOM_PAGE_SIZE) - 1,
  );

  return roomBrowserUrl({ ...search, from: lastPage * PUBLIC_ROOM_PAGE_SIZE });
}

export function roomBrowserUrl({ q, live, from, roomType }: RoomBrowserSearch) {
  const params = new URLSearchParams();

  if (roomType) params.set('type', roomType.toLowerCase());

  if (q) params.set('q', q);

  if (live) params.set('live', 'true');

  if (from > 0) params.set('from', String(from));

  const query = params.toString();

  return query ? `/rooms/explore?${query}` : '/rooms/explore';
}
