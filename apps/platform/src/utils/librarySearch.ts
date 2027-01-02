import type { PublicRoomSearch, RoomType } from '@vibes/models';
import { PUBLIC_ROOM_PAGE_SIZE } from '@vibes/shared/constants';
import { roomPageOffset } from './roomDiscovery';
import { roomLibraryPage, type SavedRoom } from './roomLibrary';

export const libraryTabs = [
  'discover',
  'recent',
  'favourites',
  'mine',
] as const;

export type LibraryTab = (typeof libraryTabs)[number];

export interface LibrarySearch {
  tab: LibraryTab;
  from: number;
  q: string;
  roomType: RoomType | null;
}

export function readLibrarySearch(href: string): LibrarySearch {
  const params = new URL(href).searchParams;
  const tab = libraryTabs.find((value) => value === params.get('tab'));
  const type = params.get('type');

  return {
    tab: tab ?? 'discover',
    from: roomPageOffset(params.get('from')),
    q: (params.get('q') ?? '').trim().slice(0, 100),
    roomType: type === 'music' ? 'MUSIC' : type === 'watch' ? 'WATCH' : null,
  };
}

export function libraryUrl({ tab, q, roomType }: LibrarySearch, from = 0) {
  const params = new URLSearchParams({ tab });

  if (from) params.set('from', String(from));
  if (q) params.set('q', q);
  if (roomType) params.set('type', roomType.toLowerCase());

  return `/library?${params}`;
}

export function savedLibraryPage(search: LibrarySearch, entries: SavedRoom[]) {
  return roomLibraryPage(
    { entries },
    {
      tab: search.tab === 'discover' ? 'public' : search.tab,
      from: search.from,
      query: search.q.toLowerCase(),
      roomType: search.roomType ?? undefined,
    },
  );
}

export function publicRoomSearch({
  from,
  q,
  roomType,
}: LibrarySearch): PublicRoomSearch {
  return {
    from,
    to: from + PUBLIC_ROOM_PAGE_SIZE - 1,
    ...(q && { q }),
    ...(roomType && { roomType }),
  };
}

export const loadError = 'Rooms could not be loaded. Try again in a moment.';
