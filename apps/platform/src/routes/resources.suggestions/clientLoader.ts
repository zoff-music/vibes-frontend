import type { ClientLoaderFunctionArgs } from '@kasperrt/smolter/preact';
import { api } from '@vibes/api';
import {
  rankRoomSuggestions,
  roomSuggestionQuery,
} from '@vibes/shared/room-suggestions';
import type { RoomSuggestionsData } from '../../utils/roomSuggestions';

export async function clientLoader({
  request,
}: ClientLoaderFunctionArgs): Promise<RoomSuggestionsData> {
  const query = roomSuggestionQuery(
    new URL(request.url).searchParams.get('q') ?? '',
  );
  if (!query) return { query, rooms: [] };
  const [error, result] = await api.v3.get(
    '/rooms/public',
    { $search: { q: query, live: false, from: 0, to: 9 } },
    { retry: 0, signal: request.signal },
  );
  return {
    query,
    rooms: error ? [] : rankRoomSuggestions(result.rooms, query),
  };
}
