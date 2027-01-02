import { PUBLIC_ROOM_PAGE_SIZE } from '../constants';

export type RoomDiscoveryTab = 'public' | 'recent' | 'favourites' | 'mine';

export function roomPageOffset(value: string | null) {
  const from = Number(value);
  if (
    !Number.isSafeInteger(from) ||
    from < 0 ||
    from > 2_147_483_647 - PUBLIC_ROOM_PAGE_SIZE
  )
    return 0;
  return Math.floor(from / PUBLIC_ROOM_PAGE_SIZE) * PUBLIC_ROOM_PAGE_SIZE;
}
