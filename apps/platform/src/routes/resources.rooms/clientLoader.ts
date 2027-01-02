import type { ClientLoaderFunctionArgs } from '@kasperrt/smolter/preact';
import {
  apiV3,
  createPublicRoomPageRequest,
  getRoomSummaries,
} from '@vibes/api';
import type { PublicRoomResultV3 } from '@vibes/models';
import { PUBLIC_ROOM_PAGE_SIZE } from '@vibes/shared/constants';
import { useRoomLibraryStore } from '../../stores/roomLibraryStore';
import {
  discoveryRoomType,
  type RoomDiscoveryData,
  roomPageOffset,
  roomTabPreference,
  selectRoomDiscoveryTab,
} from '../../utils/roomDiscovery';
import {
  libraryCookie,
  roomLibraryPage,
  savedRooms,
} from '../../utils/roomLibrary';

const getPublicRooms = createPublicRoomPageRequest(apiV3);

export async function clientLoader({
  request,
  params,
}: ClientLoaderFunctionArgs): Promise<RoomDiscoveryData> {
  const url = new URL(request.url);
  const paging = url.pathname === '/resources/rooms';
  const from = paging ? roomPageOffset(url.searchParams.get('from')) : 0;
  const roomType = discoveryRoomType(request, params.experience);
  const cookie = libraryCookie();
  const entries = savedRooms(useRoomLibraryStore.getState().rooms);
  const preference = roomTabPreference(cookie, roomType);
  let publicPage: PublicRoomResultV3 | null = null;
  if (paging || !preference || preference === 'public') {
    const [error, result] = await getPublicRooms(
      { live: false, from, to: from + PUBLIC_ROOM_PAGE_SIZE - 1 },
      { signal: request.signal },
      paging && url.searchParams.get('intent') === 'prefetch',
    );
    if (!error) publicPage = result;
  }
  const tab = paging
    ? 'public'
    : selectRoomDiscoveryTab(
        cookie,
        entries.some((room) => room.recent),
        Boolean(publicPage?.count),
        roomType,
      );
  const page = roomLibraryPage(
    { entries },
    { tab, publicRooms: publicPage?.rooms },
  );
  const details =
    tab === 'public'
      ? { rooms: [], failed: false }
      : await getRoomSummaries(apiV3, page.entries, request.signal);
  return { tab, publicPage, library: { ...page, ...details } };
}
