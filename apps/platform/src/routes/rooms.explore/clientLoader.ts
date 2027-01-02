import {
  type ClientLoaderFunctionArgs,
  data,
  redirect,
} from '@kasperrt/smolter/preact';
import {
  apiV3,
  createPublicRoomPageRequest,
  getRateLimitResponse,
  getRoomSummaries,
} from '@vibes/api';
import { useRoomLibraryStore } from '../../stores/roomLibraryStore';
import { getCurrentPath } from '../../utils/navigationHistory';
import {
  libraryCookie,
  roomLibraryPage,
  savedRooms,
} from '../../utils/roomLibrary';
import {
  publicRoomPageSize,
  type RoomBrowserLoaderData,
  readRoomBrowserSearch,
  roomBrowserRedirect,
  roomBrowserTab,
} from './utils/search';

const getPublicRooms = createPublicRoomPageRequest(apiV3);

export async function clientLoader(args: ClientLoaderFunctionArgs) {
  const { request, reason } = args;
  const search = readRoomBrowserSearch(request);
  const entering = getCurrentPath() !== '/rooms/explore';
  const prefetch =
    new URL(request.url).searchParams.get('intent') === 'prefetch';
  const tab = prefetch ? 'public' : roomBrowserTab(libraryCookie(), search);
  if (tab !== 'public') {
    if (!entering)
      return { result: null, search, tab } satisfies RoomBrowserLoaderData;
    const page = roomLibraryPage(
      { entries: savedRooms(useRoomLibraryStore.getState().rooms) },
      { tab, roomType: search.roomType },
    );
    const details = await getRoomSummaries(apiV3, page.entries, request.signal);
    return {
      result: null,
      search,
      tab,
      library: { ...page, ...details },
    } satisfies RoomBrowserLoaderData;
  }
  const page = getPublicRooms(
    {
      q: search.q,
      roomType: search.roomType,
      live: search.live,
      from: search.from,
      to: search.from + publicRoomPageSize - 1,
    },
    { signal: request.signal },
    prefetch,
  );

  const view = { search, tab };

  // Only a fresh visit can show the library before its public list arrives.
  // Keep existing results mounted for filters, retries and page redirects.
  if (
    (reason === 'navigation' || reason === 'prefetch') &&
    entering &&
    search.from === 0
  ) {
    return {
      result: null,
      ...view,
      firstPage: page.then(([error, result]) => (error ? null : result)),
    } satisfies RoomBrowserLoaderData;
  }

  const [error, result] = await page;
  if (error || !result) {
    const rateLimitResponse = getRateLimitResponse([error]);
    return data({ result: null, ...view } satisfies RoomBrowserLoaderData, {
      status: rateLimitResponse?.status ?? 503,
      ...(rateLimitResponse && { headers: rateLimitResponse.headers }),
    });
  }

  const destination = roomBrowserRedirect(result, search);

  if (destination) return redirect(destination);

  return { result, ...view } satisfies RoomBrowserLoaderData;
}
