import { createRoomDiscoveryRequests } from '@vibes/api';
import type { Providers, PublicRoomV3 } from '@vibes/models';
import type { RequestArgs, RequestResult } from '@vibes/shared/requests';
import { tvApi, tvApiV3 } from '@/lib/api';

export interface DiscoveryData {
  providers: Providers;
  publicRooms: PublicRoomV3[];
  publicTotal: number;
  warning: string;
}

const requests = createRoomDiscoveryRequests(tvApi);

export async function loadDiscovery({
  params,
  signal,
}: RequestArgs): Promise<RequestResult<DiscoveryData>> {
  const roomType =
    params.roomType === 'MUSIC' || params.roomType === 'WATCH'
      ? params.roomType
      : undefined;

  const [providersResult, roomsResult] = await Promise.all([
    requests.fetchProviders({ signal }),
    tvApiV3.get(
      '/rooms/public',
      {
        $search: {
          from: 0,
          to: 11,
          ...(roomType && { roomType }),
        },
      },
      { signal, retry: 0 },
    ),
  ]);
  const error = providersResult[0] ?? roomsResult[0];

  return {
    data: {
      providers: providersResult[1] ?? [],
      publicRooms: roomsResult[1]?.rooms ?? [],
      publicTotal: roomsResult[1]?.total ?? 0,
      warning: error
        ? 'Some live-room data is unavailable. You can still join by name.'
        : '',
    },
    error: '',
  };
}
