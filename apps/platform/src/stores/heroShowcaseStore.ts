import type { RoomType } from '@vibes/models';
import { create } from 'zustand';

interface HeroShowcaseState {
  /** The room type the home headline is showing, or null off the home page. */
  roomType: RoomType | null;
  show: (roomType: RoomType | null) => void;
}

// The home headline alternates between music and watch; the page glow follows.
export const useHeroShowcaseStore = create<HeroShowcaseState>((set) => ({
  roomType: null,
  show: (roomType) => set({ roomType }),
}));
