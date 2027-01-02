import { api, getRoomSummaries } from '@vibes/api';
import type { PublicRoomV3 } from '@vibes/models';
import {
  type LibrarySearch,
  loadError,
  publicRoomSearch,
  type savedLibraryPage,
} from '../utils/librarySearch';

export interface LibraryResult {
  rooms: PublicRoomV3[];
  publicTotal: number | null;
  totalRooms: number | null;
  error: string | null;
}
export async function readLibrary(
  search: LibrarySearch,
  saved: ReturnType<typeof savedLibraryPage> | null,
  signal: AbortSignal,
): Promise<LibraryResult> {
  if (saved) {
    const details = await getRoomSummaries(api.v3, saved.entries, signal);
    return {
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
      { retry: 0, signal },
    ),
    api.v2.get(
      '/stats',
      { $search: search.roomType ? { roomType: search.roomType } : {} },
      {
        retry: 0,
        signal,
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
