import type { PublicRoomV3 } from '@vibes/models';
import { PublicRoomTile } from '@vibes/ui/web';
import { memo, useEffect, useMemo, useState } from 'preact/compat';
import { useRoomLibraryStore } from '../../../stores/roomLibraryStore';

interface RoomBrowserResultsProps {
  rooms: (Pick<PublicRoomV3, 'id' | 'name' | 'roomType'> &
    Partial<
      Pick<
        PublicRoomV3,
        | 'listenerCount'
        | 'playlistItemCount'
        | 'isPlaying'
        | 'currentPlaylistItem'
      >
    >)[];
  onJoin: (roomId: string) => void;
}

export const RoomBrowserResults = memo(function RoomBrowserResults({
  rooms,
  onJoin,
}: RoomBrowserResultsProps) {
  const [mounted, setMounted] = useState(false);
  const libraryRooms = useRoomLibraryStore((state) => state.rooms);
  const toggleFavourite = useRoomLibraryStore((state) => state.toggleFavourite);

  useEffect(() => {
    setMounted(true);
  }, []);

  const favouriteIds = useMemo(
    () =>
      new Set(
        mounted
          ? libraryRooms
              .filter((entry) => entry.favourite)
              .map((entry) => entry.id)
          : [],
      ),
    [libraryRooms, mounted],
  );

  const adminIds = useMemo(
    () =>
      new Set(
        mounted
          ? libraryRooms.filter((entry) => entry.admin).map((entry) => entry.id)
          : [],
      ),
    [libraryRooms, mounted],
  );

  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {rooms.map((room) => (
        <li key={room.id} className="min-w-0">
          <PublicRoomTile
            room={room}
            onJoin={onJoin}
            favourite={favouriteIds.has(room.id)}
            adminBadge={adminIds.has(room.id)}
            onToggleFavourite={() =>
              toggleFavourite({
                id: room.id,
                name: room.name,
                roomType: room.roomType,
              })
            }
            detailsPlaceholder="Saved on this browser"
          />
        </li>
      ))}
    </ul>
  );
});
