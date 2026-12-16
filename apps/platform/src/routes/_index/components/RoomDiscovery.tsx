import { Link, useFetcher } from '@kasperrt/smolter/preact';
import type { PublicRoomV3 } from '@vibes/models';
import { ArrowRightIcon, LinkButton, PublicRoomTile } from '@vibes/ui/web';
import { useEffect, useMemo, useState } from 'preact/compat';
import {
  type LibraryTab,
  LibraryTabs,
} from '../../../components/rooms/LibraryTabs';
import { useRoomListRef } from '../../../components/rooms/useRoomListRef';
import { useExperience } from '../../../hooks/useExperience';
import { useRoomLibraryStore } from '../../../stores/roomLibraryStore';
import {
  type RoomDiscoveryData,
  saveRoomDiscoveryTab,
} from '../../../utils/roomDiscovery';
import { routePrefetch } from '../../../utils/routePrefetch';
import { warmRoomView } from '../../../utils/warmRoomEntry';
import type { clientLoader } from '../../resources.rooms/clientLoader';

type LibraryView = 'public' | 'recent' | 'favourites' | 'mine';

interface RoomDiscoveryProps {
  initial: RoomDiscoveryData;
  onJoinRoom: (roomId: string) => void;
}

/** Reserve six rows on a fresh visit and the previous list height on Back. */
export function RoomDiscoverySkeleton() {
  const list = useRoomListRef('home', true);
  return (
    <section
      ref={list}
      aria-busy="true"
      aria-label="Rooms"
      className="overflow-clip"
    >
      <div className="bg-theme-surface mb-3 h-11 w-64 max-w-full rounded-xl" />
      <div className="grid gap-x-4 gap-y-1 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3, 4, 5, 6].map((slot) => (
          <div className="bg-theme-surface h-18.5 rounded-xl" key={slot} />
        ))}
      </div>
    </section>
  );
}

export function RoomDiscovery({ initial, onJoinRoom }: RoomDiscoveryProps) {
  const list = useRoomListRef('home', false);
  const prefetch = routePrefetch();
  const roomType = useExperience();
  const [selected, setSelected] = useState<LibraryView>(initial.tab);
  const [mounted, setMounted] = useState(false);
  const fetcher = useFetcher<typeof clientLoader>();
  const libraryRooms = useRoomLibraryStore((state) => state.rooms);
  const toggleFavourite = useRoomLibraryStore((state) => state.toggleFavourite);

  useEffect(() => {
    setMounted(true);
  }, []);

  const data =
    (selected === 'public' || selected === 'recent') &&
    fetcher.data?.tab === selected
      ? fetcher.data
      : initial;

  const knownRoomDetails = useMemo(() => {
    const map = new Map<string, PublicRoomV3>();
    for (const room of data.publicRooms ?? []) map.set(room.id, room);
    for (const room of data.recentRooms ?? []) map.set(room.id, room);
    return map;
  }, [data.publicRooms, data.recentRooms]);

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

  const scopedLibrary = useMemo(
    () => (mounted ? libraryRooms : []),
    [libraryRooms, mounted],
  );

  const favouriteRooms = useMemo(
    () =>
      scopedLibrary
        .filter((entry) => entry.favourite)
        .map((entry) => knownRoomDetails.get(entry.id) ?? entry),
    [knownRoomDetails, scopedLibrary],
  );

  const myRooms = useMemo(
    () =>
      scopedLibrary
        .filter((entry) => entry.admin)
        .map((entry) => knownRoomDetails.get(entry.id) ?? entry),
    [knownRoomDetails, scopedLibrary],
  );

  const recentLibraryRooms = useMemo(() => {
    const serverRecent = data.recentRooms ?? [];
    const merged = new Map<
      string,
      Pick<PublicRoomV3, 'id' | 'name' | 'roomType'> &
        Partial<
          Pick<
            PublicRoomV3,
            | 'listenerCount'
            | 'playlistItemCount'
            | 'isPlaying'
            | 'currentPlaylistItem'
          >
        >
    >();
    for (const room of serverRecent) merged.set(room.id, room);
    for (const entry of scopedLibrary) {
      if (entry.visitedAt > 0 && !merged.has(entry.id)) {
        merged.set(entry.id, knownRoomDetails.get(entry.id) ?? entry);
      }
    }
    for (const room of data.history) {
      if (!merged.has(room.id)) {
        merged.set(room.id, { ...room, roomType: room.roomType ?? roomType });
      }
    }
    return Array.from(merged.values());
  }, [
    data.history,
    data.recentRooms,
    knownRoomDetails,
    roomType,
    scopedLibrary,
  ]);

  const unavailable = selected === 'public' && data.publicRooms === null;
  const visibleRooms =
    selected === 'public'
      ? (data.publicRooms ?? [])
      : selected === 'recent'
        ? recentLibraryRooms
        : selected === 'favourites'
          ? favouriteRooms
          : myRooms;

  const tabs: LibraryTab<LibraryView>[] = [
    { id: 'public', label: 'Discover' },
    {
      id: 'recent',
      label: 'Recent',
      ...(mounted &&
        recentLibraryRooms.length > 0 && {
          count: recentLibraryRooms.length,
        }),
    },
    {
      id: 'favourites',
      label: 'Favourites',
      ...(mounted &&
        favouriteRooms.length > 0 && {
          count: favouriteRooms.length,
        }),
    },
    {
      id: 'mine',
      label: 'My Rooms',
      ...(mounted && myRooms.length > 0 && { count: myRooms.length }),
    },
  ];

  const emptyMessage =
    selected === 'favourites'
      ? 'Use the heart on a room to save it here.'
      : selected === 'mine'
        ? 'Rooms you create or manage appear here.'
        : selected === 'recent'
          ? 'Join a room to see it here.'
          : 'No public rooms are available right now. Start your own room above.';

  const selectView = (view: LibraryView) => {
    if (view === selected) return;
    setSelected(view);
    if (view === 'public' || view === 'recent') {
      saveRoomDiscoveryTab(view, roomType);
      void fetcher.load(`/resources/rooms?tab=${view}&type=${roomType}`);
    }
  };

  return (
    <section ref={list} aria-labelledby="home-rooms-heading">
      <h2 id="home-rooms-heading" className="sr-only">
        Rooms
      </h2>
      <div className="mb-3 flex items-center justify-between gap-2 max-sm:flex-wrap">
        <LibraryTabs
          label="Room library views"
          tabs={tabs}
          selected={selected}
          onSelect={selectView}
        />
        <Link
          to="/rooms/explore"
          prefetch={prefetch}
          aria-label="See all rooms"
          className="group text-theme-muted hover:text-theme focus-visible:ring-secondary inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-1 rounded-md text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none"
        >
          <span className="max-[350px]:sr-only">See all</span>
          <ArrowRightIcon
            aria-hidden="true"
            className="size-3.5 transition-transform duration-150 group-hover:translate-x-0.5 motion-reduce:transition-none"
          />
        </Link>
      </div>

      <section
        aria-label={`${selected} rooms`}
        aria-busy={fetcher.state !== 'idle'}
        className="min-h-20"
      >
        {visibleRooms.length > 0 && (
          <div
            data-nosnippet=""
            className="grid gap-x-4 gap-y-1 sm:grid-cols-2 lg:grid-cols-3"
          >
            {visibleRooms.map((room, index) => (
              <div key={room.id} className="min-w-0">
                <PublicRoomTile
                  room={room}
                  onJoin={onJoinRoom}
                  onJoinIntent={warmRoomView}
                  prefetch={index === 0 ? prefetch : 'intent'}
                  favourite={favouriteIds.has(room.id)}
                  adminBadge={adminIds.has(room.id)}
                  onToggleFavourite={() =>
                    toggleFavourite({
                      id: room.id,
                      name: room.name,
                      roomType: room.roomType,
                    })
                  }
                  variant="row"
                />
              </div>
            ))}
          </div>
        )}
        {visibleRooms.length === 0 && !unavailable && (
          <div className="flex flex-wrap items-center justify-between gap-4 py-5 text-sm">
            <p className="text-theme-muted">{emptyMessage}</p>
            {selected === 'mine' && (
              <LinkButton
                to={
                  roomType === 'WATCH'
                    ? '/rooms/create?type=watch'
                    : '/rooms/create'
                }
                variant="tertiary"
                size="small"
              >
                Create a room
              </LinkButton>
            )}
          </div>
        )}
        {visibleRooms.length === 0 && unavailable && (
          <div className="py-5 text-sm">
            <p className="text-theme-muted">
              Public rooms are temporarily unavailable.
            </p>
          </div>
        )}
        {fetcher.error && (
          <p role="status" className="text-theme-muted mt-2 text-sm">
            Could not refresh rooms. Showing the last loaded details.
          </p>
        )}
      </section>
    </section>
  );
}
