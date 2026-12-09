import type { ClientLoaderFunctionArgs } from '@kasperrt/smolter/preact';
import { api } from '@vibes/api';
import {
  loadError,
  publicRoomSearch,
  readLibrarySearch,
} from '../../utils/librarySearch';

export async function clientLoader({ request }: ClientLoaderFunctionArgs) {
  const search = readLibrarySearch(request.url);
  if (search.tab !== 'discover') {
    return { rooms: [], publicTotal: null, totalRooms: null, error: null };
  }

  const [[error, result], [statsError, stats]] = await Promise.all([
    api.v3.get(
      '/rooms/public',
      { $search: publicRoomSearch(search) },
      { retry: 0, signal: request.signal },
    ),
    api.v2.get(
      '/stats',
      { $search: search.roomType ? { roomType: search.roomType } : {} },
      {
        retry: 0,
        signal: request.signal,
        cacheRequest: true,
        cacheTimeToLive: 10_000,
      },
    ),
  ]);

  return {
    rooms: result?.rooms ?? [],
    publicTotal: result?.total ?? null,
    totalRooms: statsError ? null : (stats?.totalRooms ?? null),
    error: error ? loadError : null,
  };
}
