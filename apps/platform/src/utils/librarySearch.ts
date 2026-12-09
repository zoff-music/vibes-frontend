import type { PublicRoomSearch, RoomType } from '@vibes/models';

export const libraryTabs = [
  'discover',
  'recent',
  'favourites',
  'mine',
] as const;

export type LibraryTab = (typeof libraryTabs)[number];

export interface LibrarySearch {
  tab: LibraryTab;
  q: string;
  roomType: RoomType | null;
}

export function readLibrarySearch(href: string): LibrarySearch {
  const params = new URL(href).searchParams;
  const tab = libraryTabs.find((value) => value === params.get('tab'));
  const type = params.get('type');

  return {
    tab: tab ?? 'discover',
    q: (params.get('q') ?? '').trim().slice(0, 100),
    roomType: type === 'music' ? 'MUSIC' : type === 'watch' ? 'WATCH' : null,
  };
}

export function libraryUrl({ tab, q, roomType }: LibrarySearch) {
  const params = new URLSearchParams({ tab });

  if (q) params.set('q', q);
  if (roomType) params.set('type', roomType.toLowerCase());

  return `/library?${params}`;
}

export function publicRoomSearch({
  q,
  roomType,
}: LibrarySearch): PublicRoomSearch {
  return {
    from: 0,
    to: 49,
    ...(q && { q }),
    ...(roomType && { roomType }),
  };
}

export const loadError = 'Rooms could not be loaded. Try again in a moment.';
