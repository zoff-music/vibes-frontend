import type { LoaderFunctionArgs } from '@kasperrt/smolter/preact';
import {
  rankRoomSuggestions,
  roomSuggestionQuery,
} from '@vibes/shared/room-suggestions';
import { getServerApiV3 } from '../../http.server';
import type { RoomSuggestionsData } from '../../utils/roomSuggestions';

export async function loader({
  request,
}: LoaderFunctionArgs): Promise<RoomSuggestionsData> {
  const query = roomSuggestionQuery(
    new URL(request.url).searchParams.get('q') ?? '',
  );
  if (!query) return { query, rooms: [] };
  const [error, result] = await getServerApiV3(request).get(
    '/rooms/public',
    { $search: { q: query, live: false, from: 0, to: 9 } },
    { retry: 0, signal: request.signal },
  );
  return {
    query,
    rooms: error ? [] : rankRoomSuggestions(result.rooms, query),
  };
}
