import type { PublicRoomV3 } from '@vibes/models';
import { safeWrap } from '@vibes/shared';
import type {
  RoomDiscoveryTab,
  RoomLibrarySnapshot,
} from '@vibes/shared/room-library';
import { ROOM_DISCOVERY_TAB_COOKIE } from '../constants/roomDiscovery';

export interface RoomDiscoveryData {
  tab: RoomDiscoveryTab;
  library: RoomLibrarySnapshot;
  publicRooms: PublicRoomV3[] | null;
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

export function discoveryRoomType(search: URLSearchParams) {
  return search.get('type')?.toLowerCase() === 'watch' ? 'WATCH' : 'MUSIC';
}
