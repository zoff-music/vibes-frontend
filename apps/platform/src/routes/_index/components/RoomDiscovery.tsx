import { useFetcher } from '@kasperrt/smolter/preact';
import type { PublicRoomV3 } from '@vibes/models';
import { classNames } from '@vibes/shared';
import { ArrowRightIcon, LinkButton, PublicRoomTile } from '@vibes/ui/web';
import { useEffect, useMemo, useState } from 'preact/compat';
import { useExperience } from '../../../hooks/useExperience';
import { useRoomLibraryStore } from '../../../stores/roomLibraryStore';
import {
  type RoomDiscoveryData,
  saveRoomDiscoveryTab,
} from '../../../utils/roomDiscovery';
import type { clientLoader } from '../../resources.rooms/clientLoader';

type LibraryView = 'public' | 'recent' | 'favourites' | 'mine';

interface RoomDiscoveryProps {
  initial: RoomDiscoveryData;
  onJoinRoom: (roomId: string) => void;
}

export function RoomDiscovery({ initial, onJoinRoom }: RoomDiscoveryProps) {
  const roomType = useExperience();
  const [typeFilter, setTypeFilter] = useState('all');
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

  const filteredRooms = visibleRooms.filter(
    (room) => typeFilter === 'all' || room.roomType === typeFilter,
  );

  const tabs: { id: LibraryView; label: string; count?: number }[] = [
    { id: 'public', label: 'Public' },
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
      ? 'Click the heart on any room to pin it to Favourites for one-click access.'
      : selected === 'mine'
        ? 'Rooms you create or sign into as admin appear here automatically.'
        : selected === 'recent'
          ? 'Join a room to see it here.'
          : 'No public rooms are available right now. Start your own room above.';

  return (
    <section aria-label="Rooms" className="border-theme mt-4 border-t pt-8">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Room library views"
          className="border-theme bg-theme-surface inline-flex flex-wrap items-center gap-1 rounded-xl border p-1"
        >
          {tabs.map((tab) => {
            const active = selected === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  if (tab.id === selected) return;
                  setSelected(tab.id);
                  if (tab.id === 'public' || tab.id === 'recent') {
                    saveRoomDiscoveryTab(tab.id, roomType);
                    void fetcher.load(
                      `/resources/rooms?tab=${tab.id}&type=${roomType}`,
                    );
                  }
                }}
                className={classNames(
                  'inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary',
                  active
                    ? 'border-theme-strong bg-theme-elevated text-theme shadow-xs'
                    : 'border-transparent text-theme-muted hover:text-theme',
                )}
              >
                <span>{tab.label}</span>
                {tab.count !== undefined && (
                  <span className="text-theme-subtle tabular-nums">
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <select
            aria-label="Room type"
            value={typeFilter}
            onChange={(event) => setTypeFilter(event.currentTarget.value)}
            className="border-theme bg-theme text-theme focus-visible:ring-secondary h-9 rounded-lg border px-2 text-xs focus-visible:ring-2 focus-visible:outline-none"
          >
            <option value="all">All rooms</option>
            <option value="MUSIC">Music</option>
            <option value="WATCH">Watch</option>
          </select>
          <LinkButton
            prefetch="intent"
            to={
              typeFilter === 'all'
                ? '/rooms/explore?live=false'
                : `/rooms/explore?live=false&type=${typeFilter.toLowerCase()}`
            }
            variant="ghost"
            size="small"
            className="group gap-1.5"
          >
            Browse all rooms
            <ArrowRightIcon
              aria-hidden="true"
              className="size-3.5 transition-transform duration-150 group-hover:translate-x-0.5 motion-reduce:transition-none"
            />
          </LinkButton>
        </div>
      </div>

      <section
        aria-label={`${selected} rooms`}
        aria-busy={fetcher.state !== 'idle'}
        className="min-h-20"
      >
        {filteredRooms.length > 0 && (
          <div
            key={selected}
            className="stagger-in grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
          >
            {filteredRooms.map((room) => (
              <div key={room.id} className="min-w-0">
                <PublicRoomTile
                  room={room}
                  onJoin={onJoinRoom}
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
              </div>
            ))}
          </div>
        )}
        {filteredRooms.length === 0 && !unavailable && (
          <div className="border-theme bg-theme-surface flex flex-wrap items-center justify-between gap-4 rounded-2xl border px-5 py-6 text-sm">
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
        {filteredRooms.length === 0 && unavailable && (
          <div className="border-theme bg-theme-surface rounded-2xl border px-5 py-6 text-sm">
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
