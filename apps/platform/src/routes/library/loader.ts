import type { LoaderFunctionArgs } from '@kasperrt/smolter/preact';
import { getServerApi, getServerApiV3 } from '../../http.server';
import {
  loadError,
  publicRoomSearch,
  readLibrarySearch,
} from '../../utils/librarySearch';

export async function loader({ request }: LoaderFunctionArgs) {
  const search = readLibrarySearch(request.url);
  if (search.tab !== 'discover') {
    return { rooms: [], publicTotal: null, totalRooms: null, error: null };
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
    rooms: result?.rooms ?? [],
    publicTotal: result?.total ?? null,
    totalRooms: statsError ? null : (stats?.totalRooms ?? null),
    error: error ? loadError : null,
  };
}
