import type { PublicRoomV3 } from '@vibes/models';
import { useEffect, useState } from 'react';
import type { MutationArgs, RequestResult } from '../requests';
import {
  ROOM_SUGGESTION_DELAY_MS,
  rankRoomSuggestions,
  roomSuggestionQuery,
} from '../utils/roomSuggestions';
import { useRequest } from './use-request';

type SuggestionRequest = (
  args: MutationArgs,
) => Promise<RequestResult<PublicRoomV3[]>>;

interface SuggestionResult {
  query: string;
  rooms: PublicRoomV3[];
}

/**
 * Searches public rooms shortly after typing stops, for apps that read through
 * typed request functions. The request receives the search as `params.q`.
 */
export function useRoomSuggestionSearch(
  value: string,
  enabled: boolean,
  request: SuggestionRequest,
) {
  const query = roomSuggestionQuery(value);
  const [result, setResult] = useState<SuggestionResult>({
    query: '',
    rooms: [],
  });
  const [, load] = useRequest(request);

  useEffect(() => {
    if (!enabled || !query) return;
    let current = true;
    const timer = setTimeout(() => {
      void load({ params: { q: query } }).then((response) => {
        if (current && response.data)
          setResult({ query, rooms: response.data });
      });
    }, ROOM_SUGGESTION_DELAY_MS);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [enabled, query, load]);

  // Until the new search answers, narrow the previous results instead of flashing.
  const known =
    result.query === query
      ? result.rooms
      : result.rooms.filter((room) => room.id.toLowerCase().includes(query));
  return enabled && query ? rankRoomSuggestions(known, query) : [];
}
