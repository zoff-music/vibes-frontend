import type { PublicRoomResultV3, PublicRoomV3 } from '@vibes/models';
import { PUBLIC_ROOM_PAGE_SIZE } from '@vibes/shared/constants';
import { safeWrap } from '@vibes/shared/wrap';
import { ROOM_DISCOVERY_TAB_COOKIE } from '../constants/roomDiscovery.ts';
import type { RoomLibrarySnapshot } from './roomLibrary';

export type RoomListEntry = Pick<PublicRoomV3, 'id' | 'name' | 'roomType'> &
  Partial<PublicRoomV3>;

export type RoomDiscoveryTab = 'public' | 'recent' | 'favourites' | 'mine';

export interface RoomDiscoveryData {
  tab: RoomDiscoveryTab;
  library: RoomLibrarySnapshot;
  publicPage: PublicRoomResultV3 | null;
}

type RoomTabScope = PublicRoomV3['roomType'] | 'EXPLORE';

export function roomTabPreference(cookie: string, scope: RoomTabScope) {
  const cookieName = `${ROOM_DISCOVERY_TAB_COOKIE}-${scope.toLowerCase()}`;
  const preference = cookie
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${cookieName}=`))
    ?.slice(cookieName.length + 1);
  if (
    preference === 'public' ||
    preference === 'recent' ||
    preference === 'favourites' ||
    preference === 'mine'
  )
    return preference;
  return undefined;
}

export function selectRoomDiscoveryTab(
  cookie: string,
  hasHistory: boolean,
  hasPublicRooms: boolean,
  roomType: PublicRoomV3['roomType'],
): RoomDiscoveryTab {
  return (
    roomTabPreference(cookie, roomType) ??
    (hasHistory && !hasPublicRooms ? 'recent' : 'public')
  );
}

export function saveRoomDiscoveryTab(
  tab: RoomDiscoveryTab,
  scope: RoomTabScope,
) {
  const cookieName = `${ROOM_DISCOVERY_TAB_COOKIE}-${scope.toLowerCase()}`;
  safeWrap(() => {
    // biome-ignore lint/suspicious/noDocumentCookie: synchronous preference keeps immediate reloads and SSR in sync across browsers.
    document.cookie = `${cookieName}=${tab}; Path=/; Max-Age=31536000; SameSite=Lax${location.protocol === 'https:' ? '; Secure' : ''}`;
  });
}

export function discoveryRoomType(request: Request, experience?: string) {
  const type = new URL(request.url).searchParams.get('type');
  return experience === 'watch' || type?.toLowerCase() === 'watch'
    ? 'WATCH'
    : 'MUSIC';
}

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
