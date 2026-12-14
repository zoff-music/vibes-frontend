import {
  type ClientLoaderFunctionArgs,
  data,
  redirect,
} from '@kasperrt/smolter/preact';
import {
  apiV3,
  createPublicRoomPageRequest,
  getRateLimitResponse,
} from '@vibes/api';
import { getCurrentPath } from '../../utils/navigationHistory';
import {
  publicRoomPageSize,
  type RoomBrowserLoaderData,
  readRoomBrowserSearch,
  roomBrowserRedirect,
} from './utils/search';

const getPublicRooms = createPublicRoomPageRequest(apiV3);

export async function clientLoader({
  request,
  reason,
}: ClientLoaderFunctionArgs) {
  const search = readRoomBrowserSearch(request);
  const page = getPublicRooms(
    {
      q: search.q,
      roomType: search.roomType,
      live: search.live,
      from: search.from,
      to: search.from + publicRoomPageSize - 1,
    },
    { signal: request.signal },
    new URL(request.url).searchParams.get('intent') === 'prefetch',
  );

  // Only a fresh visit can show the library before its public list arrives.
  // Keep existing results mounted for filters, retries and page redirects.
  if (
    (reason === 'navigation' || reason === 'prefetch') &&
    getCurrentPath() !== '/rooms/explore' &&
    search.from === 0
  ) {
    return {
      result: null,
      search,
      firstPage: page.then(([error, result]) => (error ? null : result)),
    } satisfies RoomBrowserLoaderData;
  }

  const [error, result] = await page;
  if (error || !result) {
    const rateLimitResponse = getRateLimitResponse([error]);
    return data({ result: null, search } satisfies RoomBrowserLoaderData, {
      status: rateLimitResponse?.status ?? 503,
      ...(rateLimitResponse && { headers: rateLimitResponse.headers }),
    });
  }

  const destination = roomBrowserRedirect(result, search);

  if (destination) return redirect(destination);

  return { result, search } satisfies RoomBrowserLoaderData;
}
