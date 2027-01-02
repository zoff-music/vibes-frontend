import type { ClientLoaderFunctionArgs } from '@kasperrt/smolter/preact';
import { api, createRoomSuggestionsRequest } from '@vibes/api';
import {
  rankRoomSuggestions,
  roomSuggestionQuery,
} from '@vibes/shared/room-suggestions';
import type { RoomSuggestionsData } from '../../utils/roomSuggestions';

const suggestRooms = createRoomSuggestionsRequest(api.v3);

export async function clientLoader({
  request,
}: ClientLoaderFunctionArgs): Promise<RoomSuggestionsData> {
  const query = roomSuggestionQuery(
    new URL(request.url).searchParams.get('q') ?? '',
  );
  if (!query) return { query, rooms: [] };
  const [, rooms] = await suggestRooms(query, request.signal);
  return {
    query,
    rooms: rooms ? rankRoomSuggestions(rooms, query) : [],
  };
}
