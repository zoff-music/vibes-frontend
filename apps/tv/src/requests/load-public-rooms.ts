import { getRequestErrorMessage } from '@vibes/api';
import type { PublicRoomResultV3 } from '@vibes/models';
import type { RequestResult } from '@vibes/shared/requests';
import { tvApiV3 } from '@/lib/api';
import type { TvRoomTypeFilter } from '@/utils/recent-rooms';

interface PublicRoomPage {
  from: number;
  query?: string;
  roomType: TvRoomTypeFilter;
  signal: AbortSignal;
}

export async function loadPublicRooms({
  from,
  query,
  roomType,
  signal,
}: PublicRoomPage): Promise<RequestResult<PublicRoomResultV3>> {
  const [error, data] = await tvApiV3.get(
    '/rooms/public',
    {
      $search: {
        ...(roomType !== 'ALL' && { roomType }),
        ...(query !== undefined && { live: false, q: query.slice(0, 100) }),
        from,
        to: from + 11,
      },
    },
    { signal, retry: 0 },
  );

  return {
    data,
    error: error
      ? await getRequestErrorMessage(error, 'Could not load rooms. Try again.')
      : '',
  };
}
