import type { PublicRoomV3 } from '@vibes/models';

/** Public rooms matching what was typed into a room name field. */
export interface RoomSuggestionsData {
  query: string;
  rooms: PublicRoomV3[];
}
