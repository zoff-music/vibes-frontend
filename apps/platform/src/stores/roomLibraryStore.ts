import { safeWrap } from '@vibes/shared';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export interface LibraryRoom {
  id: string;
  name: string;
  roomType: 'MUSIC' | 'WATCH';
  visitedAt: number;
  favourite: boolean;
  admin: boolean;
}

interface RoomLibraryState {
  rooms: LibraryRoom[];
  remember: (
    room: Pick<LibraryRoom, 'id' | 'name' | 'roomType'>,
    admin: boolean,
  ) => void;
  toggleFavourite: (
    room: Pick<LibraryRoom, 'id' | 'name' | 'roomType'>,
  ) => void;
  forget: (id: string) => void;
}

const storage = {
  getItem: (name: string) =>
    safeWrap(() => localStorage.getItem(name))[1] ?? null,
  setItem: (name: string, value: string) => {
    safeWrap(() => localStorage.setItem(name, value));
  },
  removeItem: (name: string) => {
    safeWrap(() => localStorage.removeItem(name));
  },
};

export const useRoomLibraryStore = create<RoomLibraryState>()(
  persist(
    (set) => ({
      rooms: [],
      remember: (room, admin) =>
        set((state) => {
          const existing = state.rooms.find((entry) => entry.id === room.id);
          return {
            rooms: [
              {
                id: room.id,
                name: room.name,
                roomType: room.roomType,
                visitedAt: Date.now(),
                favourite: existing?.favourite ?? false,
                admin,
              },
              ...state.rooms.filter((entry) => entry.id !== room.id),
            ],
          };
        }),
      toggleFavourite: (room) =>
        set((state) => {
          const existing = state.rooms.find((entry) => entry.id === room.id);
          if (existing)
            return {
              rooms: state.rooms.map((entry) =>
                entry.id === room.id
                  ? { ...entry, favourite: !entry.favourite }
                  : entry,
              ),
            };
          return {
            rooms: [
              ...state.rooms,
              {
                id: room.id,
                name: room.name,
                roomType: room.roomType,
                visitedAt: 0,
                favourite: true,
                admin: false,
              },
            ],
          };
        }),
      forget: (id) =>
        set((state) => ({
          rooms: state.rooms.filter((room) => room.id !== id),
        })),
    }),
    {
      name: 'zoff-room-library',
      storage: createJSONStorage(() => storage),
      partialize: ({ rooms }) => ({ rooms }),
    },
  ),
);
