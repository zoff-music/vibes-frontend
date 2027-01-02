import { useFetcher } from '@kasperrt/smolter/preact';
import type { PublicRoomV3 } from '@vibes/models';
import {
  ROOM_SUGGESTION_DELAY_MS,
  rankRoomSuggestions,
  roomSuggestionQuery,
} from '@vibes/shared/room-suggestions';
import { useEffect } from 'preact/compat';
import type { clientLoader } from '../routes/resources.suggestions/clientLoader';

interface RoomSuggestionsOptions {
  value: string;
  enabled: boolean;
  onSelect: (room: PublicRoomV3) => void;
}

import { type RoomSuggestions, useRoomSuggestionControls } from '@vibes/ui/web';

/**
 * Suggests public rooms while a room name is typed. Results float over the page;
 * the field keeps focus, so typing and submitting work as before.
 */
export function useRoomSuggestions({
  value,
  enabled,
  onSelect,
}: RoomSuggestionsOptions): RoomSuggestions {
  const fetcher = useFetcher<typeof clientLoader>();
  const query = roomSuggestionQuery(value);
  const load = fetcher.load;
  useEffect(() => {
    if (!enabled || !query) return;
    const timer = setTimeout(() => {
      void load(`/resources/suggestions?q=${encodeURIComponent(query)}`);
    }, ROOM_SUGGESTION_DELAY_MS);
    return () => clearTimeout(timer);
  }, [enabled, query, load]);

  // Until the new search answers, narrow the previous results instead of flashing.
  const known = fetcher.data?.rooms ?? [];
  const rooms =
    enabled && query
      ? rankRoomSuggestions(
          fetcher.data?.query === query
            ? known
            : known.filter((room) => room.id.toLowerCase().includes(query)),
          query,
        )
      : [];
  return useRoomSuggestionControls(query, rooms, onSelect);
}
