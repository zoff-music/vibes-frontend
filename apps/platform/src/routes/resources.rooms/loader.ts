import type { LoaderFunctionArgs } from '@kasperrt/smolter/preact';
import { createPublicRequestCache, getRoomSummaries } from '@vibes/api';
import type { PublicRoomResultV3 } from '@vibes/models';
import { ROOM_PREVIEW_LIMIT } from '@vibes/shared/constants';
import { readRoomLibrary, roomLibraryPage } from '@vibes/shared/room-library';
import { ROOM_PREVIEW_SEARCH } from '../../constants/roomDiscovery';
import { getServerApiV3 } from '../../http.server';
import {
  discoveryRoomType,
  type RoomDiscoveryData,
  roomTabPreference,
  selectRoomDiscoveryTab,
} from '../../utils/roomDiscovery';

const readPublicRooms = createPublicRequestCache<PublicRoomResultV3>(10_000);

export async function loader({
  request,
}: LoaderFunctionArgs): Promise<RoomDiscoveryData> {
  const api = getServerApiV3(request);
  const cookie = request.headers.get('cookie') ?? '';
  const roomType = discoveryRoomType(new URL(request.url).searchParams);
  const index = readRoomLibrary(cookie);
  const preference = roomTabPreference(cookie, roomType);
  let publicRooms: RoomDiscoveryData['publicRooms'] = null;
  if (!preference || preference === 'public') {
    const apiOrigin =
      process.env.VITE_API_URL_INTERNAL || new URL(request.url).origin;
    const [error, result] = await readPublicRooms(
      `${apiOrigin}:all`,
      (signal) =>
        api.get(
          '/rooms/public',
          { $search: ROOM_PREVIEW_SEARCH },
          { retry: 0, signal },
        ),
      request.signal,
    );
    if (!error) publicRooms = result.rooms.slice(0, ROOM_PREVIEW_LIMIT);
  }

  const tab = selectRoomDiscoveryTab(
    cookie,
    index.entries.some((room) => room.recent),
    Boolean(publicRooms?.length),
    roomType,
  );
  const page = roomLibraryPage(index, { tab, publicRooms, preview: true });
  const details =
    tab === 'public'
      ? { rooms: [], failed: false }
      : await getRoomSummaries(api, page.entries, request.signal);
  return {
    tab,
    publicRooms,
    library: { ...page, ...details },
  };
}
