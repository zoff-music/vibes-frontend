import type { PublicRoomV3 } from '@vibes/models';
import { splitRoomSections } from '@vibes/ui/shared';
import { PublicRoomTile } from '@vibes/ui/web';
import { memo, useEffect, useMemo, useState } from 'preact/compat';
import { useRoomLibraryStore } from '../../../stores/roomLibraryStore';
import { routePrefetch } from '../../../utils/routePrefetch';
import { warmRoomView } from '../../../utils/warmRoomEntry';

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
  featureLive?: boolean;
  onJoin: (roomId: string) => void;
}

export const RoomBrowserResults = memo(function RoomBrowserResults({
  rooms,
  featureLive = false,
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

  const { featured, remaining } = splitRoomSections(rooms, featureLive);
  // All tiles share the same small route module. Only observe the first
  // visible row, keeping the full view and room requests off the initial path.
  const firstRoom = featured[0] ?? remaining[0];
  const renderRoom = (
    room: RoomBrowserResultsProps['rooms'][number],
    variant: 'featured' | 'row',
  ) => (
    <li key={room.id} className="min-w-0 snap-start">
      <PublicRoomTile
        room={room}
        onJoin={onJoin}
        onJoinIntent={warmRoomView}
        prefetch={room === firstRoom ? routePrefetch() : 'intent'}
        priorityArtwork={room === featured[0]}
        favourite={favouriteIds.has(room.id)}
        adminBadge={adminIds.has(room.id)}
        onToggleFavourite={() =>
          toggleFavourite({
            id: room.id,
            name: room.name,
            roomType: room.roomType,
          })
        }
        variant={variant}
      />
    </li>
  );

  return (
    <div data-nosnippet="">
      {featured.length > 0 && (
        <section aria-label="Live now" className="mb-5">
          <h2 className="text-theme mb-2 font-sans text-base font-bold tracking-normal normal-case">
            Live now
          </h2>
          <ul className="-m-1 grid snap-x snap-mandatory [scrollbar-width:none] auto-cols-[84%] grid-flow-col gap-3 overflow-x-auto p-1 sm:auto-cols-[45%] md:grid-flow-row md:grid-cols-3 md:gap-4">
            {featured.map((room) => renderRoom(room, 'featured'))}
          </ul>
        </section>
      )}
      {remaining.length > 0 && (
        <>
          {featured.length > 0 && (
            <h2 className="text-theme mb-1 font-sans text-base font-bold tracking-normal normal-case">
              More rooms
            </h2>
          )}
          <ul className="grid gap-x-4 gap-y-1 sm:grid-cols-2 lg:grid-cols-3">
            {remaining.map((room) => renderRoom(room, 'row'))}
          </ul>
        </>
      )}
    </div>
  );
});
