import type { PublicRoomResultV3 } from '@vibes/models';
import type { RequestArgs, RequestResult } from '@vibes/shared/requests';
import { mobileRoomPageSize } from '@/constants/public-rooms';
import { getRequestErrorMessage, mobileApiV3 } from '@/lib/api';

export async function loadPublicRooms({
  params,
  signal,
}: RequestArgs): Promise<RequestResult<PublicRoomResultV3>> {
  const parsedFrom = Number(params.from ?? 0);
  const from =
    Number.isSafeInteger(parsedFrom) && parsedFrom >= 0 ? parsedFrom : 0;
  const roomType =
    params.roomType === 'MUSIC' || params.roomType === 'WATCH'
      ? params.roomType
      : undefined;
  const [error, data] = await mobileApiV3.get(
    '/rooms/public',
    {
      $search: {
        ...(roomType && { roomType }),
        live: params.live === 'true',
        q: (params.q ?? '').slice(0, 100),
        from,
        to: from + mobileRoomPageSize - 1,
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
