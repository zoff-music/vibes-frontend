import type { LoaderFunctionArgs } from '@kasperrt/smolter/preact';
import { getRoomSummaries } from '@vibes/api';
import { getServerApi, getServerApiV3 } from '../../http.server';
import {
  loadError,
  publicRoomSearch,
  readLibrarySearch,
  savedLibraryPage,
} from '../../utils/librarySearch';
import { readRoomLibrary } from '../../utils/roomLibrary';

export async function loader({ request }: LoaderFunctionArgs) {
  const search = readLibrarySearch(request.url);
  if (search.tab !== 'discover') {
    const saved = savedLibraryPage(
      search,
      readRoomLibrary(request.headers.get('cookie') ?? '').entries,
    );
    const details = await getRoomSummaries(
      getServerApiV3(request),
      saved.entries,
      request.signal,
    );
    return {
      saved,
      rooms: details.rooms,
      publicTotal: null,
      totalRooms: null,
      error: details.failed ? loadError : null,
    };
  }

  const options = { retry: 0, signal: request.signal };
  const [[error, result], [statsError, stats]] = await Promise.all([
    getServerApiV3(request).get(
      '/rooms/public',
      { $search: publicRoomSearch(search) },
      options,
    ),
    getServerApi(request).v2.get(
      '/stats',
      { $search: search.roomType ? { roomType: search.roomType } : {} },
      options,
    ),
  ]);

  return {
    saved: null,
    rooms: result?.rooms ?? [],
    publicTotal: result?.total ?? null,
    totalRooms: statsError ? null : (stats?.totalRooms ?? null),
    error: error ? loadError : null,
  };
}
