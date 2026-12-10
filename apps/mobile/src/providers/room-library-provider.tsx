import { safeWrap } from '@vibes/shared';
import {
  createContext,
  type PropsWithChildren,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { getSecureValue, setSecureValue } from '@/lib/secure-storage';
import { roomLibraryStorageKey } from '@/lib/storage-keys';
import { useRoomSession } from '@/providers/app-provider';
import {
  forgetLibraryRoom,
  type LibraryRoom,
  parseLibraryRooms,
  rememberLibraryRoom,
  toggleFavouriteLibraryRoom,
} from '@/utils/room-library';

interface RoomLibraryActions {
  forget: (id: string) => void;
  isFavourite: (id: string) => boolean;
  remember: (
    room: Pick<LibraryRoom, 'id' | 'name' | 'roomType'>,
    admin: boolean,
  ) => void;
  toggleFavourite: (
    room: Pick<LibraryRoom, 'id' | 'name' | 'roomType'>,
  ) => void;
}

type RoomLibraryContextValue = readonly [LibraryRoom[], RoomLibraryActions];

const RoomLibraryContext = createContext<RoomLibraryContextValue | null>(null);

export function RoomLibraryProvider({ children }: PropsWithChildren) {
  const { room } = useRoomSession();
  const [rooms, setRooms] = useState<LibraryRoom[]>([]);
  const loadedRef = useRef(false);

  const persistRooms = useCallback((nextRooms: LibraryRoom[]) => {
    const [error, serialized] = safeWrap(() => JSON.stringify(nextRooms));
    if (error || !serialized) return;
    void setSecureValue(roomLibraryStorageKey, serialized);
  }, []);

  useEffect(() => {
    let active = true;
    void getSecureValue(roomLibraryStorageKey).then(([, stored]) => {
      if (!active) return;
      loadedRef.current = true;
      const parsed = parseLibraryRooms(stored);
      if (parsed.length > 0) {
        setRooms((current) => {
          if (current.length === 0) return parsed;
          const merged = [...current];
          for (const item of parsed) {
            if (!merged.some((entry) => entry.id === item.id)) {
              merged.push(item);
            }
          }
          return merged;
        });
      }
    });

    return () => {
      active = false;
    };
  }, []);

  const remember = useCallback(
    (entry: Pick<LibraryRoom, 'id' | 'name' | 'roomType'>, admin: boolean) => {
      setRooms((current) => {
        const next = rememberLibraryRoom(current, entry, admin);
        if (loadedRef.current) persistRooms(next);
        return next;
      });
    },
    [persistRooms],
  );

  const toggleFavourite = useCallback(
    (entry: Pick<LibraryRoom, 'id' | 'name' | 'roomType'>) => {
      setRooms((current) => {
        const next = toggleFavouriteLibraryRoom(current, entry);
        persistRooms(next);
        return next;
      });
    },
    [persistRooms],
  );

  const forget = useCallback(
    (id: string) => {
      setRooms((current) => {
        const next = forgetLibraryRoom(current, id);
        persistRooms(next);
        return next;
      });
    },
    [persistRooms],
  );

  useEffect(() => {
    if (!room) return;
    remember(
      {
        id: room.id,
        name: room.name,
        roomType: room.roomType,
      },
      Boolean(room.isAdmin),
    );
  }, [remember, room]);

  const favouriteIds = useMemo(
    () =>
      new Set(
        rooms.filter((entry) => entry.favourite).map((entry) => entry.id),
      ),
    [rooms],
  );

  const isFavourite = useCallback(
    (id: string) => favouriteIds.has(id),
    [favouriteIds],
  );

  const actions = useMemo<RoomLibraryActions>(
    () => ({ forget, isFavourite, remember, toggleFavourite }),
    [forget, isFavourite, remember, toggleFavourite],
  );

  const value = useMemo<RoomLibraryContextValue>(
    () => [rooms, actions] as const,
    [actions, rooms],
  );

  return (
    <RoomLibraryContext.Provider value={value}>
      {children}
    </RoomLibraryContext.Provider>
  );
}

export function useRoomLibrary(): RoomLibraryContextValue {
  const context = useContext(RoomLibraryContext);
  if (!context) {
    throw new Error('useRoomLibrary must be used within RoomLibraryProvider.');
  }

  return context;
}
