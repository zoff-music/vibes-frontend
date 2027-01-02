import type { ClientLoaderFunctionArgs } from '@kasperrt/smolter/preact';
import { api, getRoomSummaries } from '@vibes/api';
import { useRoomLibraryStore } from '../../stores/roomLibraryStore';
import {
  loadError,
  publicRoomSearch,
  readLibrarySearch,
  savedLibraryPage,
} from '../../utils/librarySearch';
import { savedRooms } from '../../utils/roomLibrary';

export async function clientLoader({ request }: ClientLoaderFunctionArgs) {
  const search = readLibrarySearch(request.url);
  if (search.tab !== 'discover') {
    const saved = savedLibraryPage(
      search,
      savedRooms(useRoomLibraryStore.getState().rooms),
    );
    const details = await getRoomSummaries(
      api.v3,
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
    saved: null,
    rooms: result?.rooms ?? [],
    publicTotal: result?.total ?? null,
    totalRooms: statsError ? null : (stats?.totalRooms ?? null),
    error: error ? loadError : null,
  };
}
