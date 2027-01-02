import type { LoaderFunctionArgs } from '@kasperrt/smolter/preact';
import { createPublicRequestCache, getRoomSummaries } from '@vibes/api';
import type { PublicRoomResultV3 } from '@vibes/models';
import { PUBLIC_ROOM_PAGE_SIZE } from '@vibes/shared/constants';
import { getServerApiV3 } from '../../http.server';
import {
  discoveryRoomType,
  type RoomDiscoveryData,
  roomTabPreference,
  selectRoomDiscoveryTab,
} from '../../utils/roomDiscovery';
import { readRoomLibrary, roomLibraryPage } from '../../utils/roomLibrary';

const readPublicRooms = createPublicRequestCache<PublicRoomResultV3>(10_000);

export async function loader({
  request,
  params,
}: LoaderFunctionArgs): Promise<RoomDiscoveryData> {
  const api = getServerApiV3(request);
  const cookie = request.headers.get('cookie') ?? '';
  const roomType = discoveryRoomType(request, params.experience);
  const index = readRoomLibrary(cookie);
  const preference = roomTabPreference(cookie, roomType);
  let publicPage: PublicRoomResultV3 | null = null;
  if (!preference || preference === 'public') {
    const apiOrigin =
      process.env.VITE_API_URL_INTERNAL || new URL(request.url).origin;
    const [error, result] = await readPublicRooms(
      `${apiOrigin}:all`,
      (signal) =>
        api.get(
          '/rooms/public',
          { $search: { live: false, from: 0, to: PUBLIC_ROOM_PAGE_SIZE - 1 } },
          { retry: 0, signal },
        ),
      request.signal,
    );
    if (!error) publicPage = result;
  }

  const tab = selectRoomDiscoveryTab(
    cookie,
    index.entries.some((room) => room.recent),
    Boolean(publicPage?.count),
    roomType,
  );
  const page = roomLibraryPage(index, { tab, publicRooms: publicPage?.rooms });
  const details =
    tab === 'public'
      ? { rooms: [], failed: false }
      : await getRoomSummaries(api, page.entries, request.signal);
  return {
    tab,
    publicPage,
    library: { ...page, ...details },
  };
}
