import type { PublicRoomV3 } from '@vibes/models';
import { useId, useState } from 'preact/hooks';
import type { RoomSuggestions } from '../components/RoomSuggestionList';

export function useRoomSuggestionControls(
  query: string,
  rooms: PublicRoomV3[],
  onSelect: (room: PublicRoomV3) => void,
): RoomSuggestions {
  const listId = useId();
  const [focused, setFocused] = useState(false);
  const [dismissed, setDismissed] = useState<string | null>(null);
  const [selection, setSelection] = useState({ query, index: -1 });
  const activeIndex = selection.query === query ? selection.index : -1;
  const setActiveIndex = (index: number) => setSelection({ query, index });
  const expanded = focused && dismissed !== query && rooms.length > 0;
  const optionId = (index: number) => `${listId}-${index}`;

  const select = (room: PublicRoomV3) => {
    setDismissed(query);
    onSelect(room);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    // An autofocused field can be focused before the page hydrates.
    if (!focused) setFocused(true);
    if (event.isComposing) return false;
    if (event.key === 'Escape' && expanded) {
      setDismissed(query);
      return true;
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      if (!rooms.length) return false;
      setDismissed(null);
      const step = event.key === 'ArrowDown' ? 1 : -1;
      // Moving past either end returns to the typed text (index -1).
      const slots = rooms.length + 1;
      const next = expanded
        ? ((activeIndex + 1 + step + slots) % slots) - 1
        : step > 0
          ? 0
          : rooms.length - 1;
      setActiveIndex(next);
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
    onFocusIn: () => {
      setFocused(true);
      setDismissed(null);
    },
    onFocusOut: (event) => {
      const container = event.currentTarget as Node | null;
      const next = event.relatedTarget as Node | null;
      if (container && next && container.contains(next)) return;
      setFocused(false);
      setActiveIndex(-1);
    },
  };
}
