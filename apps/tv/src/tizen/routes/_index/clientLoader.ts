import type { ClientLoaderFunctionArgs } from '@kasperrt/smolter/preact';
import { getRequestErrorMessage } from '@vibes/api';
import type { Providers, PublicRoomV3, RoomSnapshot } from '@vibes/models';
import { tizenApi } from '@/tizen/api';
import type { TvRoomTypeFilter } from '@/utils/recent-rooms';

export interface TizenSessionLoaderData {
  roomType: TvRoomTypeFilter;
  error: string;
  providers: Providers;
  publicRooms: PublicRoomV3[];
  publicTotal: number;
  roomId: string;
  snapshot: RoomSnapshot | null;
}

export async function clientLoader({
  request,
}: ClientLoaderFunctionArgs): Promise<TizenSessionLoaderData> {
  const searchParams = new URL(request.url).searchParams;
  const roomId = searchParams.get('room')?.trim() ?? '';
  const options = { signal: request.signal };
  const rawType = searchParams.get('type');
  const roomType: TvRoomTypeFilter =
    rawType === 'watch' ? 'WATCH' : rawType === 'music' ? 'MUSIC' : 'ALL';
  const discoveryResults = await Promise.all([
    tizenApi.get('/providers', null, options),
    tizenApi.v3.get(
      '/rooms/public',
      {
        $search: {
          from: 0,
          to: 11,
          ...(roomType !== 'ALL' && { roomType }),
        },
      },
      options,
    ),
  ]);
  const providers = discoveryResults[0][1] ?? [];
  const publicRooms = discoveryResults[1][1]?.rooms ?? [];
  const publicTotal = discoveryResults[1][1]?.total ?? publicRooms.length;

  if (!roomId) {
    return {
      roomType,
      error: '',
      providers,
      publicRooms,
      publicTotal,
      roomId: '',
      snapshot: null,
    };
  }

  const [roomError, room] = await tizenApi.v2.get(
    '/room-resolutions',
    { $search: { name: roomId } },
    options,
  );
  if (roomError || !room) {
    return {
      roomType,
      error: await getRequestErrorMessage(
        roomError,
        'Could not load that room.',
      ),
      providers,
      publicRooms,
      publicTotal,
      roomId: '',
      snapshot: null,
    };
  }
  const snapshotResults = await Promise.all([
    tizenApi.v3.get('/rooms/{id}/items', { id: room.id, $search: {} }, options),
    tizenApi.v2.get('/rooms/{id}/states', { id: room.id }, options),
  ]);
  const requestError = snapshotResults[0][0] ?? snapshotResults[1][0];
  const playlistItems = snapshotResults[0][1]?.data;
  const playback = snapshotResults[1][1];

  if (requestError || !room || !playlistItems || !playback) {
    return {
      roomType,
      error: await getRequestErrorMessage(
        requestError,
        'Could not load that room.',
      ),
      providers,
      publicRooms,
      publicTotal,
      roomId: '',
      snapshot: null,
    };
  }

  return {
    roomType: room.roomType,
    error: '',
    providers,
    publicRooms,
    publicTotal,
    roomId: room.id,
    snapshot: { playback, room, playlistItems },
  };
}
