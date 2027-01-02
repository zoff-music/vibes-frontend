import { safeWrap } from '@vibes/shared';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { ROOM_LIBRARY_COOKIE } from '../constants/roomDiscovery';
import { desktopBridge } from '../utils/desktopBridge';
import {
  libraryCookie,
  readRoomLibrary,
  saveRoomLibrary,
} from '../utils/roomLibrary';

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
      name: ROOM_LIBRARY_COOKIE,
      storage: createJSONStorage(() => storage),
      partialize: ({ rooms }) => ({ rooms }),
    },
  ),
);

if (typeof document !== 'undefined' && !desktopBridge()) {
  const { rooms } = useRoomLibraryStore.getState();
  const { entries, legacy } = readRoomLibrary(libraryCookie());
  // History-only browsers can have visits missing from local storage. Preserve
  // their relative order behind the visits that have timestamps.
  if (legacy || !rooms.length) {
    const known = new Set(rooms.map((room) => room.id));
    const missing = entries.filter((entry) => !known.has(entry.id));
    if (missing.length) {
      useRoomLibraryStore.setState({
        rooms: [
          ...rooms,
          ...missing.map(({ recent, ...room }, index) => ({
            ...room,
            visitedAt: recent ? missing.length - index : 0,
          })),
        ],
      });
    }
    const library = useRoomLibraryStore.getState().rooms;
    if (legacy && library.length) saveRoomLibrary(library);
  }
  useRoomLibraryStore.subscribe((state) => saveRoomLibrary(state.rooms));
}
