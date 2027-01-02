import type { PublicRoomV3 } from '@vibes/models';
import { useRoomSuggestionSearch } from '@vibes/shared/use-room-suggestion-search';
import { useRoomSuggestionControls } from '@vibes/ui/web';
import { suggestRooms } from '../requests/createRoom';

interface RoomSuggestionOptions {
  value: string;
  enabled: boolean;
  onSelect: (room: PublicRoomV3) => void;
}

export function useRoomSuggestions({
  value,
  enabled,
  onSelect,
}: RoomSuggestionOptions) {
  const matches = useRoomSuggestionSearch(value, enabled, suggestRooms);
  return useRoomSuggestionControls(value, matches, onSelect);
}
