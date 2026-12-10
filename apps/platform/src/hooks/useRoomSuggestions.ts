import { useFetcher } from '@kasperrt/smolter/preact';
import type { PublicRoomV3 } from '@vibes/models';
import {
  ROOM_SUGGESTION_DELAY_MS,
  rankRoomSuggestions,
  roomSuggestionQuery,
} from '@vibes/shared/room-suggestions';
import { useEffect, useId, useState } from 'preact/compat';
import type { clientLoader } from '../routes/resources.suggestions/clientLoader';

interface RoomSuggestionsOptions {
  value: string;
  enabled: boolean;
  onSelect: (room: PublicRoomV3) => void;
}

export interface RoomSuggestions {
  listId: string;
  rooms: PublicRoomV3[];
  expanded: boolean;
  activeIndex: number;
  activeId?: string;
  optionId: (index: number) => string;
  setActiveIndex: (index: number) => void;
  select: (room: PublicRoomV3) => void;
  /** Handles arrow keys, Enter and Escape; returns whether it used the key. */
  onKeyDown: (event: KeyboardEvent) => boolean;
  onFocusIn: () => void;
  onFocusOut: (event: FocusEvent) => void;
}

/**
 * Suggests public rooms while a room name is typed. Results float over the page;
 * the field keeps focus, so typing and submitting work as before.
 */
export function useRoomSuggestions({
  value,
  enabled,
  onSelect,
}: RoomSuggestionsOptions): RoomSuggestions {
  const listId = useId();
  const fetcher = useFetcher<typeof clientLoader>();
  const query = roomSuggestionQuery(value);
  const [focused, setFocused] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const load = fetcher.load;
  useEffect(() => {
    setDismissed(false);
    setActiveIndex(-1);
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
  const expanded = focused && !dismissed && rooms.length > 0;
  const optionId = (index: number) => `${listId}-${index}`;

  const select = (room: PublicRoomV3) => {
    setDismissed(true);
    onSelect(room);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    // An autofocused field can be focused before the page hydrates.
    if (!focused) setFocused(true);
    if (event.isComposing) return false;
    if (event.key === 'Escape' && expanded) {
      setDismissed(true);
      return true;
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      if (!rooms.length) return false;
      setDismissed(false);
      const step = event.key === 'ArrowDown' ? 1 : -1;
      // Moving past either end returns to the typed text (index -1).
      setActiveIndex((index) => {
        if (!expanded) return step > 0 ? 0 : rooms.length - 1;
        const slots = rooms.length + 1;
        return ((index + 1 + step + slots) % slots) - 1;
      });
      return true;
    }
    const active = rooms[activeIndex];
    if (event.key === 'Enter' && expanded && active) {
      select(active);
      return true;
    }
    return false;
  };

  return {
    listId,
    rooms,
    expanded,
    activeIndex: expanded ? activeIndex : -1,
    ...(expanded && rooms[activeIndex] && { activeId: optionId(activeIndex) }),
    optionId,
    setActiveIndex,
    select,
    onKeyDown,
    onFocusIn: () => setFocused(true),
    onFocusOut: (event) => {
      const container = event.currentTarget as Node | null;
      const next = event.relatedTarget as Node | null;
      if (container && next && container.contains(next)) return;
      setFocused(false);
      setActiveIndex(-1);
    },
  };
}
