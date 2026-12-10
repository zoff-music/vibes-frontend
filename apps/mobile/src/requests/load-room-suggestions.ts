import type { PublicRoomV3 } from '@vibes/models';
import type { RequestArgs, RequestResult } from '@vibes/shared/requests';
import { mobileApiV3 } from '@/lib/api';

/** Public rooms whose link matches `params.q`, for the room name field. */
export async function loadRoomSuggestions({
  params,
  signal,
}: RequestArgs): Promise<RequestResult<PublicRoomV3[]>> {
  const [error, data] = await mobileApiV3.get(
    '/rooms/public',
    {
      $search: {
        q: (params.q ?? '').slice(0, 100),
        live: false,
        from: 0,
        to: 9,
      },
    },
    { signal, retry: 0 },
  );
  return { data: data?.rooms ?? null, error: error ? 'No suggestions.' : '' };
}
