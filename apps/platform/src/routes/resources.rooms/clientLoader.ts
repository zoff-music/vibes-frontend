import type { ClientLoaderFunctionArgs } from '@kasperrt/smolter/preact';
import {
  apiV3,
  createPublicRoomPageRequest,
  getRoomSummaries,
} from '@vibes/api';
import { ROOM_PREVIEW_LIMIT } from '@vibes/shared/constants';
import {
  libraryCookie,
  roomLibraryPage,
  savedRooms,
  useRoomLibraryStore,
} from '@vibes/shared/room-library';
import { ROOM_PREVIEW_SEARCH } from '../../constants/roomDiscovery';
import {
  discoveryRoomType,
  type RoomDiscoveryData,
  roomTabPreference,
  selectRoomDiscoveryTab,
} from '../../utils/roomDiscovery';

const getPublicRooms = createPublicRoomPageRequest(apiV3);

export async function clientLoader({
  request,
}: ClientLoaderFunctionArgs): Promise<RoomDiscoveryData> {
  const url = new URL(request.url);
  const discover = url.pathname === '/resources/rooms';
  const roomType = discoveryRoomType(url.searchParams);
  const cookie = libraryCookie();
  const entries = savedRooms(useRoomLibraryStore.getState().rooms);
  const preference = roomTabPreference(cookie, roomType);
  let publicRooms: RoomDiscoveryData['publicRooms'] = null;
  if (discover || !preference || preference === 'public') {
    const [error, result] = await getPublicRooms(
      ROOM_PREVIEW_SEARCH,
      { signal: request.signal },
      discover && url.searchParams.get('intent') === 'prefetch',
    );
    if (!error) publicRooms = result.rooms.slice(0, ROOM_PREVIEW_LIMIT);
  }
  const tab = discover
    ? 'public'
    : selectRoomDiscoveryTab(
        cookie,
        entries.some((room) => room.recent),
        Boolean(publicRooms?.length),
        roomType,
      );
  const page = roomLibraryPage(
    { entries },
    { tab, publicRooms, preview: true },
  );
  const details =
    tab === 'public'
      ? { rooms: [], failed: false }
      : await getRoomSummaries(apiV3, page.entries, request.signal);
  return { tab, publicRooms, library: { ...page, ...details } };
}
