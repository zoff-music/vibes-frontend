import { useFetcher } from '@kasperrt/smolter/preact';
import {
  ROOM_SUGGESTION_DELAY_MS,
  rankRoomSuggestions,
  roomSuggestionQuery,
} from '@vibes/shared/room-suggestions';
import { useEffect, useRef } from 'preact/compat';
import type { PublicRoomsData } from '@/tizen/routes/resources.rooms/clientLoader';

/** Public rooms for the Samsung room entry, read through the public rooms route. */
export function useTizenRoomSuggestions(value: string, enabled: boolean) {
  const fetcher = useFetcher<PublicRoomsData>();
  const requested = useRef('');
  const query = roomSuggestionQuery(value);
  const load = fetcher.load;

  useEffect(() => {
    if (!enabled || !query) return;
    const timer = setTimeout(() => {
      requested.current = query;
      void load(`/resources/rooms?${new URLSearchParams({ q: query })}`);
    }, ROOM_SUGGESTION_DELAY_MS);
    return () => clearTimeout(timer);
  }, [enabled, query, load]);

  if (!enabled || !query) return [];
  const known = fetcher.data?.result?.rooms ?? [];
  // Until the new search answers, narrow the previous results instead of flashing.
  return rankRoomSuggestions(
    requested.current === query
      ? known
      : known.filter((room) => room.id.toLowerCase().includes(query)),
    query,
  );
}
