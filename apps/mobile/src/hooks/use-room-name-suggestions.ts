import { useRoomSuggestionSearch } from '@vibes/shared/use-room-suggestion-search';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { View } from 'react-native';
import type { SuggestionAnchor } from '@/components/rooms/room-suggestions';
import { loadRoomSuggestions } from '@/requests/load-room-suggestions';

/**
 * Public rooms for the room name field, plus where to float them. The list is
 * positioned in `containerRef` (a view spanning the page) under `fieldRef`.
 */
export function useRoomNameSuggestions(value: string, enabled: boolean) {
  const containerRef = useRef<View>(null);
  const fieldRef = useRef<View>(null);
  const [anchor, setAnchor] = useState<SuggestionAnchor | null>(null);
  const rooms = useRoomSuggestionSearch(value, enabled, loadRoomSuggestions);

  const measure = useCallback(() => {
    const field = fieldRef.current;
    const container = containerRef.current;
    if (!field || !container) return;
    field.measureLayout(container, (left, top, width, height) =>
      setAnchor({ left, top: top + height, width }),
    );
  }, []);

  const visible = rooms.length > 0;
  useEffect(() => {
    if (visible) measure();
  }, [visible, measure]);

  return { rooms, anchor, containerRef, fieldRef, measure };
}
