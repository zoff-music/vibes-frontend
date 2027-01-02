import {
  data,
  type LoaderFunctionArgs,
  redirect,
} from '@kasperrt/smolter/preact';
import { getRateLimitResponse, getRoomSummaries } from '@vibes/api';
import { readRoomLibrary, roomLibraryPage } from '@vibes/shared/room-library';
import { getServerApiV3 } from '../../http.server';
import {
  publicRoomSearch,
  type RoomBrowserLoaderData,
  readRoomBrowserSearch,
  roomBrowserRedirect,
  roomBrowserTab,
} from './utils/search';

export async function loader(args: LoaderFunctionArgs) {
  const { request } = args;
  const search = readRoomBrowserSearch(request);
  const serverApi = getServerApiV3(request);
  const cookie = request.headers.get('cookie') ?? '';
  const tab = roomBrowserTab(cookie, search);
  const index = readRoomLibrary(cookie);
  if (tab !== 'public') {
    const page = roomLibraryPage(index, { tab, roomType: search.roomType });
    const details = await getRoomSummaries(
      serverApi,
      page.entries,
      request.signal,
    );
    return {
      result: null,
      search,
      tab,
      library: { ...page, ...details },
    } satisfies RoomBrowserLoaderData;
  }

  const [error, result] = await serverApi.get(
    '/rooms/public',
    {
      $search: publicRoomSearch(search),
    },
    { retry: 0, signal: request.signal },
  );

  const library = {
    ...roomLibraryPage(index, {
      tab,
      roomType: search.roomType,
      publicRooms: result?.rooms,
    }),
    rooms: [],
    failed: false,
  };
  if (error || !result) {
    const rateLimitResponse = getRateLimitResponse([error]);
    return data(
      { result: null, search, tab, library } satisfies RoomBrowserLoaderData,
      {
        status: rateLimitResponse?.status ?? 503,
        ...(rateLimitResponse && { headers: rateLimitResponse.headers }),
      },
    );
  }

  const destination = roomBrowserRedirect(result, search);

  if (destination) return redirect(destination);

  return { result, search, tab, library } satisfies RoomBrowserLoaderData;
}
