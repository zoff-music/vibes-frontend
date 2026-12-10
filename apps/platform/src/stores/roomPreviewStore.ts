import type { PlaylistItem, RoomType } from '@vibes/models';
import { create } from 'zustand';

export interface PreviewRoom {
  id: string;
  name: string;
  roomType: RoomType;
  currentPlaylistItem?: PlaylistItem | null;
  isPlaying?: boolean;
}

interface RoomPreviewState {
  room: PreviewRoom | null;
  toggle: (room: PreviewRoom) => void;
  close: () => void;
}

// One room previews at a time. While it does, the joined room's player is
// silenced (not paused) so the preview can be heard on its own.
export const useRoomPreviewStore = create<RoomPreviewState>((set, get) => ({
  room: null,
  toggle: (room) => set({ room: get().room?.id === room.id ? null : room }),
  close: () => set({ room: null }),
}));
