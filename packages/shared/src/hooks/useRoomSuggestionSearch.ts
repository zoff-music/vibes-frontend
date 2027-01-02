import type { PublicRoomV3 } from '@vibes/models';
import { useEffect, useState } from 'react';
import {
  ROOM_SUGGESTION_DELAY_MS,
  rankRoomSuggestions,
  roomSuggestionQuery,
} from '../utils/roomSuggestions';

type SuggestionRequest = (
  query: string,
  signal: AbortSignal,
) => Promise<[Error, null] | [null, PublicRoomV3[]]>;

interface SuggestionResult {
  query: string;
  rooms: PublicRoomV3[];
}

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

  useEffect(() => {
    if (!enabled || !query) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      const [, rooms] = await request(query, controller.signal);
      if (!controller.signal.aborted) setResult({ query, rooms: rooms ?? [] });
    }, ROOM_SUGGESTION_DELAY_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [enabled, query, request]);

  // Until the new search answers, narrow the previous results instead of flashing.
  const known =
    result.query === query
      ? result.rooms
      : result.rooms.filter((room) => room.id.toLowerCase().includes(query));
  return enabled && query ? rankRoomSuggestions(known, query) : [];
}
