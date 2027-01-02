import {
  data,
  type LoaderFunctionArgs,
  redirect,
} from '@kasperrt/smolter/preact';
import { getRateLimitResponse, getRoomSummaries } from '@vibes/api';
import { getServerApiV3 } from '../../http.server';
import { readRoomLibrary, roomLibraryPage } from '../../utils/roomLibrary';
import {
  publicRoomPageSize,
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
      $search: {
        q: search.q,
        roomType: search.roomType,
        live: search.live,
        from: search.from,
        to: search.from + publicRoomPageSize - 1,
      },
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
