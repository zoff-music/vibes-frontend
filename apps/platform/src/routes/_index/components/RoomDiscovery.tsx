import { Link, useFetcher } from '@kasperrt/smolter/preact';
import { PUBLIC_ROOM_PAGE_SIZE } from '@vibes/shared/constants';
import { ArrowRightIcon, LinkButton, PublicRoomTile } from '@vibes/ui/web';
import { useEffect, useRef } from 'preact/compat';
import { LibraryTabs } from '../../../components/rooms/LibraryTabs';
import { RoomPagination } from '../../../components/rooms/RoomPagination';
import { useRoomListRef } from '../../../components/rooms/useRoomListRef';
import { useExperience } from '../../../hooks/useExperience';
import { useRoomLibrary } from '../../../hooks/useRoomLibrary';
import { useRoomLibraryStore } from '../../../stores/roomLibraryStore';
import {
  type RoomDiscoveryData,
  type RoomDiscoveryTab,
  saveRoomDiscoveryTab,
} from '../../../utils/roomDiscovery';
import { routePrefetch } from '../../../utils/routePrefetch';
import { warmRoomView } from '../../../utils/warmRoomEntry';
import type { clientLoader } from '../../resources.rooms/clientLoader';

interface RoomDiscoveryProps {
  initial: RoomDiscoveryData;
  onJoinRoom: (roomId: string) => void;
}

/** Reserve one page on a fresh visit and the previous list height on Back. */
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
        {Array.from({ length: PUBLIC_ROOM_PAGE_SIZE }, (_, slot) => slot).map(
          (slot) => (
            <div className="bg-theme-surface h-18.5 rounded-xl" key={slot} />
          ),
        )}
      </div>
    </section>
  );
}

export function RoomDiscovery({ initial, onJoinRoom }: RoomDiscoveryProps) {
  const list = useRoomListRef('home', false);
  const prefetch = routePrefetch();
  const roomType = useExperience();
  const fetcher = useFetcher<typeof clientLoader>();
  const prefetcher = useFetcher<typeof clientLoader>();
  const toggleFavourite = useRoomLibraryStore((state) => state.toggleFavourite);
  const publicPage = fetcher.data?.publicPage ?? initial.publicPage;
  const library = useRoomLibrary({
    initial: initial.library,
    publicRooms: publicPage?.rooms,
    tab: initial.tab,
  });
  const {
    selected,
    rooms: visibleRooms,
    tabs,
    favouriteIds,
    adminIds,
  } = library;
  const discover = selected === 'public';
  const pending = discover ? fetcher.state !== 'idle' : library.pending;
  const unavailable = discover && !publicPage && !pending;
  const from = discover ? (publicPage?.from ?? 0) : library.from;
  const total = discover ? (publicPage?.total ?? 0) : library.total;
  const previous = useRef(from);
  useEffect(() => {
    if (previous.current === from) return;
    previous.current = from;
    const section = list.current;
    if (section && section.getBoundingClientRect().top < 0) {
      section.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
  }, [list, from]);

  const warmPage = (view: RoomDiscoveryTab, start: number) => {
    if (view !== 'public') return library.prefetch(view, start, undefined);
    if (prefetcher.state === 'idle') {
      void prefetcher.load(`/resources/rooms?from=${start}&intent=prefetch`);
    }
  };
  const changePage = (start: number) => {
    if (!discover) return library.setOffset(start);
    library.select('public');
    void fetcher.load(`/resources/rooms?from=${start}`);
  };

  const emptyMessage =
    selected === 'favourites'
      ? 'Use the heart on a room to save it here.'
      : selected === 'mine'
        ? 'Rooms you create or manage appear here.'
        : selected === 'recent'
          ? 'Join a room to see it here.'
          : 'No public rooms are available right now. Start your own room above.';

  const selectView = (view: RoomDiscoveryTab) => {
    if (view === selected) return;
    library.select(view);
    saveRoomDiscoveryTab(view, roomType);
    saveRoomDiscoveryTab(view, 'EXPLORE');
    if (view === 'public') void fetcher.load('/resources/rooms?from=0');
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
          onIntent={(view) => warmPage(view, 0)}
        />
        <Link
          to="/rooms/explore"
          prefetch={prefetch}
          onClick={() => saveRoomDiscoveryTab(selected, 'EXPLORE')}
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
        aria-busy={pending}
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
        {pending && visibleRooms.length === 0 && (
          <p role="status" className="text-theme-muted py-5 text-sm">
            Loading rooms…
          </p>
        )}
        {visibleRooms.length === 0 && !pending && !unavailable && (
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
        <RoomPagination
          from={from}
          total={total}
          pending={pending}
          onPage={changePage}
          onIntent={(start) => warmPage(selected, start)}
        />
        {(library.failed ||
          (discover &&
            (fetcher.error ||
              (fetcher.data?.publicPage === null && publicPage)))) && (
          <p role="status" className="text-theme-muted mt-2 text-sm">
            Could not refresh rooms. Showing the last loaded details.
          </p>
        )}
      </section>
    </section>
  );
}
