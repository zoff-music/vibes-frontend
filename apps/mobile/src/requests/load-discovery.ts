import { createRoomDiscoveryRequests } from '@vibes/api';
import type { Providers, PublicRoomV3 } from '@vibes/models';
import type { RequestArgs, RequestResult } from '@vibes/shared/requests';
import { getRequestErrorMessage, mobileApi, mobileApiV3 } from '@/lib/api';
import { filterMobileProviders } from '@/lib/mobile-content';

export interface DiscoveryData {
  providers: Providers;
  publicRooms: PublicRoomV3[];
  publicTotal: number;
  warning: string;
}

const requests = createRoomDiscoveryRequests(mobileApi);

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
    mobileApiV3.get(
      '/rooms/public',
      {
        $search: {
          from: 0,
          to: 29,
          ...(roomType && { roomType }),
        },
      },
      { signal, retry: 0 },
    ),
  ]);
  const error = providersResult[0] ?? roomsResult[0];

  return {
    data: {
      providers: filterMobileProviders(providersResult[1] ?? []),
      publicRooms: roomsResult[1]?.rooms ?? [],
      publicTotal: roomsResult[1]?.total ?? 0,
      warning: error
        ? await getRequestErrorMessage(
            error,
            'Some room discovery data is temporarily unavailable.',
          )
        : '',
    },
    error: '',
  };
}
