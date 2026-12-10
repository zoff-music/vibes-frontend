import { Link, useFetcher } from '@kasperrt/smolter/preact';
import {
  generatedPlaylistPromptMaxLength,
  type PlaylistItem,
  type PublicRoomV3,
  type RoomType,
  roomNameMaxLength,
} from '@vibes/models';
import { classNames } from '@vibes/shared';
import { chunkItems, getRoomLabels } from '@vibes/ui/shared';
import { useEffect, useMemo, useRef, useState } from 'preact/compat';
import { useGenerationMessage } from '@/hooks/use-generation-message';
import type { TizenPlaybacksData } from '@/tizen/routes/resources.playbacks/clientLoader';
import type { PublicRoomsData } from '@/tizen/routes/rooms.public/clientLoader';
import { TizenRoomSuggestions } from '@/tizen/tizen-room-suggestions';
import { useTizenRoomSuggestions } from '@/tizen/use-tizen-room-suggestions';
import {
  formatTvNowPlaying,
  type RecentTvRoom,
  type TvRoomTypeFilter,
} from '@/utils/recent-rooms';
import zoffLogo from '../../assets/icon.png';

interface TizenLandingProps {
  roomType: TvRoomTypeFilter;
  error: string;
  isAIMode: boolean;
  loading: boolean;
  onGenerateRoom: (value: string) => void;
  onJoinOrCreateRoom: (value: string) => void;
  onToggleAIMode: () => void;
  publicRooms: PublicRoomV3[];
  publicTotal: number;
  recentRooms: RecentTvRoom[];
}

type TizenLibraryTab = 'discover' | 'recent' | 'browse';

interface TizenRoomCardItem {
  id: string;
  name: string;
  roomType: RoomType;
  listenerCount?: number;
  playlistItemCount?: number;
  currentPlaylistItem?: PlaylistItem | null;
  hasInlinePlayback?: boolean;
}

export function TizenLanding({
  roomType,
  error,
  isAIMode,
  loading,
  onGenerateRoom,
  onJoinOrCreateRoom,
  onToggleAIMode,
  publicRooms,
  publicTotal,
  recentRooms,
}: TizenLandingProps) {
  const watch = roomType === 'WATCH';
  const [activeTab, setActiveTab] = useState<TizenLibraryTab>('discover');
  const [composerOpen, setComposerOpen] = useState(false);
  const [value, setValue] = useState('');
  const [query, setQuery] = useState('');
  const cardGridRef = useRef<HTMLDivElement>(null);
  const discoverRef = useRef<HTMLButtonElement>(null);
  const browser = useFetcher<PublicRoomsData>();
  const suggestions = useTizenRoomSuggestions(value, composerOpen && !isAIMode);
  const playbacksFetcher = useFetcher<TizenPlaybacksData>();
  const loadPlaybacksRef = useRef(playbacksFetcher.load);
  loadPlaybacksRef.current = playbacksFetcher.load;

  const browseLoading = browser.state !== 'idle';
  const result = browser.data?.result;

  const loadRooms = (from = 0) => {
    setActiveTab('browse');
    const params = new URLSearchParams({ from: String(from), q: query });
    if (roomType === 'MUSIC') params.set('type', 'music');
    if (roomType === 'WATCH') params.set('type', 'watch');
    void browser.load(`/rooms/public?${params}`);
  };

  const cards: TizenRoomCardItem[] = useMemo(() => {
    if (activeTab === 'recent') {
      return recentRooms
        .filter((room) => roomType === 'ALL' || room.roomType === roomType)
        .map((room) => ({
          id: room.id,
          name: room.name,
          roomType: room.roomType,
        }));
    }

    const source =
      activeTab === 'browse'
        ? (browser.data?.result?.rooms ?? [])
        : publicRooms;
    return source.slice(0, 12).map((room) => ({
      id: room.id,
      name: room.name,
      roomType: room.roomType,
      listenerCount: room.listenerCount,
      playlistItemCount: room.playlistItemCount,
      ...(room.currentPlaylistItem !== undefined && {
        currentPlaylistItem: room.currentPlaylistItem,
        hasInlinePlayback: true,
      }),
    }));
  }, [
    activeTab,
    browser.data?.result?.rooms,
    publicRooms,
    recentRooms,
    roomType,
  ]);

  const missingPlaybackIdsKey = useMemo(
    () =>
      cards
        .filter((card) => !card.hasInlinePlayback)
        .slice(0, 12)
        .map((card) => card.id)
        .join(','),
    [cards],
  );

  useEffect(() => {
    if (!missingPlaybackIdsKey) return;
    void loadPlaybacksRef.current(
      `/resources/playbacks?ids=${encodeURIComponent(missingPlaybackIdsKey)}`,
    );
  }, [missingPlaybackIdsKey]);

  useEffect(() => {
    const firstCard =
      cardGridRef.current?.querySelector<HTMLButtonElement>('button');
    (firstCard ?? discoverRef.current)?.focus();
  }, []);

  const roomRows = chunkItems(cards, gridColumns);
  const generationMessage = useGenerationMessage(isAIMode && loading);
  const playbacks = playbacksFetcher.data?.playbacks ?? {};

  const submit = () => {
    if (isAIMode) {
      onGenerateRoom(value);
      return;
    }
    onJoinOrCreateRoom(value);
  };

  const openComposer = (ai: boolean) => {
    if (composerOpen && isAIMode === ai) {
      setComposerOpen(false);
      return;
    }
    if (isAIMode !== ai) onToggleAIMode();
    setComposerOpen(true);
  };

  let placeholder = 'Room name';
  let submitLabel = 'Join or create room';
  if (isAIMode) {
    placeholder = watch
      ? 'A trip through the solar system'
      : 'Late-night synthwave for a rainy drive';
    submitLabel = 'Generate playlist';
  }
  if (loading && isAIMode) submitLabel = generationMessage;

  const totalCount =
    activeTab === 'browse'
      ? (result?.total ?? 0)
      : activeTab === 'discover'
        ? publicTotal
        : cards.length;

  return (
    <div className="tv-space-y-6 relative mx-auto flex h-full max-w-7xl flex-col overflow-y-auto px-14 py-9 2xl:max-w-none">
      <header className="flex items-center justify-between">
        <div className="tv-space-x-4 flex items-center">
          <img
            src={zoffLogo}
            alt="Zoff"
            className="size-16 shrink-0 rounded-full"
          />
          <div>
            <h1 className="text-4xl font-bold">Zoff</h1>
            <p className="text-tv-muted text-lg">Living Room Library</p>
          </div>
        </div>

        <div className="tv-space-x-3 flex items-center">
          <button
            ref={discoverRef}
            type="button"
            aria-pressed={activeTab === 'discover'}
            onClick={() => setActiveTab('discover')}
            className="border-tv-border bg-tv-card rounded-full border-2 px-6 py-3 text-xl"
          >
            Discover
          </button>
          <button
            type="button"
            aria-pressed={activeTab === 'recent'}
            onClick={() => setActiveTab('recent')}
            className="border-tv-border bg-tv-card rounded-full border-2 px-6 py-3 text-xl"
          >
            {recentRooms.length > 0
              ? `Recent (${recentRooms.length})`
              : 'Recent'}
          </button>
          <button
            type="button"
            aria-pressed={activeTab === 'browse'}
            onClick={() => loadRooms(0)}
            className="border-tv-border bg-tv-card rounded-full border-2 px-6 py-3 text-xl"
          >
            Browse
          </button>
        </div>

        <div className="tv-space-x-3 flex items-center">
          <button
            type="button"
            aria-pressed={composerOpen && !isAIMode}
            onClick={() => openComposer(false)}
            className="border-tv-border bg-tv-card rounded-full border-2 px-6 py-3 text-xl"
          >
            + Join / Create
          </button>
          <button
            type="button"
            aria-pressed={composerOpen && isAIMode}
            onClick={() => openComposer(true)}
            className={classNames(
              'rounded-full border-2 px-6 py-3 text-xl',
              composerOpen && isAIMode
                ? 'border-primary bg-primary text-white'
                : 'border-tv-border bg-tv-card',
            )}
          >
            ✦ AI Generate
          </button>
        </div>
      </header>

      {composerOpen && (
        <div className="relative z-30">
          <form
            className="tv-space-x-4 border-tv-border bg-tv-card flex items-center rounded-3xl border-2 px-6 py-4"
            onSubmit={(event) => {
              event.preventDefault();
              submit();
            }}
          >
            <input
              aria-label={isAIMode ? 'Playlist prompt' : 'Room name'}
              className="border-tv-border bg-tv-surface min-h-16 min-w-0 flex-1 rounded-full border-2 px-6 pt-2 pb-3 text-2xl"
              onChange={(event) => setValue(event.currentTarget.value)}
              placeholder={placeholder}
              maxLength={
                isAIMode ? generatedPlaylistPromptMaxLength : roomNameMaxLength
              }
              value={value}
            />
            <button
              className="border-primary bg-primary min-h-16 rounded-full border-2 px-8 text-2xl text-white disabled:opacity-40"
              disabled={loading || !value.trim()}
              type="submit"
            >
              {submitLabel}
            </button>
            <button
              type="button"
              aria-label="Close room entry"
              onClick={() => setComposerOpen(false)}
              className="border-tv-border bg-tv-surface min-h-16 rounded-full border-2 px-6 text-2xl"
            >
              ✕
            </button>
          </form>
          <TizenRoomSuggestions
            rooms={suggestions}
            disabled={loading}
            onSelect={(room) => onJoinOrCreateRoom(room.id)}
          />
        </div>
      )}

      {activeTab === 'browse' && (
        <form
          className="tv-space-x-4 border-tv-border bg-tv-card flex items-center rounded-3xl border-2 px-6 py-4"
          onSubmit={(event) => {
            event.preventDefault();
            loadRooms(0);
          }}
        >
          <input
            aria-label="Search public rooms"
            placeholder="Search public rooms by name…"
            value={query}
            maxLength={100}
            onChange={(event) => setQuery(event.currentTarget.value)}
            className="border-tv-border bg-tv-surface min-h-16 min-w-0 flex-1 rounded-full border-2 px-6 pt-2 pb-3 text-2xl"
          />
          <button
            type="submit"
            disabled={browseLoading}
            className="border-primary bg-primary min-h-16 rounded-full border-2 px-8 text-2xl text-white disabled:opacity-40"
          >
            Search
          </button>
        </form>
      )}

      <div className="flex items-center justify-between">
        <div className="tv-space-x-3 flex items-center">
          <span className="bg-accent inline-block size-3 rounded-full" />
          <h2 className="text-2xl font-bold">
            {activeTab === 'discover'
              ? 'Live & Public Rooms'
              : activeTab === 'recent'
                ? 'Recent Rooms'
                : 'Browse All Rooms'}
          </h2>
          {totalCount > 0 && (
            <span className="text-tv-muted text-lg">
              {cards.length} of {totalCount}
            </span>
          )}
        </div>

        <nav aria-label="Filter room type" className="tv-space-x-3 flex">
          <Link
            to="/"
            prefetch="intent"
            aria-current={roomType === 'ALL' ? 'page' : false}
            className="border-tv-border bg-tv-card rounded-full border-2 px-5 py-2 text-lg"
          >
            All
          </Link>
          <Link
            to="/?type=music"
            prefetch="intent"
            aria-current={roomType === 'MUSIC' ? 'page' : false}
            className="border-tv-border bg-tv-card rounded-full border-2 px-5 py-2 text-lg"
          >
            Music
          </Link>
          <Link
            to="/?type=watch"
            prefetch="intent"
            aria-current={roomType === 'WATCH' ? 'page' : false}
            className="border-tv-border bg-tv-card rounded-full border-2 px-5 py-2 text-lg"
          >
            Watch
          </Link>
        </nav>
      </div>

      {error && (
        <p className="border-primary/40 bg-tv-card text-primary rounded-2xl border-2 px-6 py-4 text-xl">
          {error}
        </p>
      )}
      {activeTab === 'browse' && browseLoading && (
        <p className="text-tv-muted text-xl">Loading rooms…</p>
      )}
      {activeTab === 'browse' && browser.data?.error && (
        <p className="text-primary text-xl">{browser.data.error}</p>
      )}

      <div className="tv-space-y-6 flex flex-col" ref={cardGridRef}>
        {!browseLoading && cards.length === 0 && (
          <div className="border-tv-border bg-tv-card rounded-3xl border-2 p-12 text-center">
            <p className="text-2xl font-bold">
              {activeTab === 'recent'
                ? 'No recent rooms yet'
                : activeTab === 'browse'
                  ? 'No rooms match your search'
                  : 'No public rooms active right now'}
            </p>
            <p className="text-tv-muted mt-2 text-lg">
              {activeTab === 'recent'
                ? 'Rooms you join on this TV will appear here for one-click access.'
                : 'Select Join / Create or AI Generate above to start a room.'}
            </p>
          </div>
        )}

        {roomRows.map((row) => (
          <div
            className="tv-space-x-6 flex"
            key={row.map((room) => room.id).join(':')}
          >
            {row.map((room) => {
              const currentItem = room.hasInlinePlayback
                ? (room.currentPlaylistItem ?? null)
                : (playbacks[room.id]?.playback.currentPlaylistItem ?? null);
              const labels = getRoomLabels(room.roomType);

              return (
                <button
                  key={room.id}
                  type="button"
                  onClick={() => onJoinOrCreateRoom(room.id)}
                  className="border-tv-border bg-tv-card flex min-w-0 flex-1 flex-col overflow-hidden rounded-3xl border-2 p-0 text-left"
                >
                  <div className="relative h-48 w-full overflow-hidden bg-black">
                    {currentItem?.thumbnailUrl && (
                      <img
                        alt=""
                        src={currentItem.thumbnailUrl}
                        className="size-full object-cover"
                      />
                    )}
                    {!currentItem?.thumbnailUrl && (
                      <div
                        className={classNames(
                          'flex size-full items-center justify-center text-5xl',
                          room.roomType === 'WATCH'
                            ? 'bg-accent/15 text-accent'
                            : 'bg-primary/15 text-primary',
                        )}
                      >
                        {room.roomType === 'WATCH' ? '▶' : '♪'}
                      </div>
                    )}
                    {room.listenerCount !== undefined && (
                      <span className="tv-space-x-2 absolute top-3 left-3 inline-flex items-center rounded-full bg-black/75 px-3.5 py-1 text-sm text-white">
                        <span
                          className={classNames(
                            'inline-block size-2 rounded-full',
                            room.listenerCount > 0
                              ? 'bg-accent'
                              : 'bg-tv-muted',
                          )}
                        />
                        <span>
                          {room.listenerCount} {labels.activity}
                        </span>
                      </span>
                    )}
                    <span
                      className={classNames(
                        'absolute top-3 right-3 rounded-full px-3 py-1 text-sm text-white',
                        room.roomType === 'WATCH'
                          ? 'bg-accent/90'
                          : 'bg-primary/90',
                      )}
                    >
                      {room.roomType === 'WATCH' ? 'Watch' : 'Music'}
                    </span>
                  </div>
                  <div className="w-full p-5">
                    <strong className="block truncate text-2xl">
                      {room.name}
                    </strong>
                    <span className="text-tv-muted mt-1 block truncate text-lg">
                      {formatTvNowPlaying(
                        currentItem,
                        room.roomType,
                        room.playlistItemCount,
                      )}
                    </span>
                  </div>
                </button>
              );
            })}
            {row.length < gridColumns &&
              spacerSlots
                .slice(0, gridColumns - row.length)
                .map((slot) => <div className="min-w-0 flex-1" key={slot} />)}
          </div>
        ))}
      </div>

      {activeTab === 'browse' && result && result.total > 12 && (
        <div className="tv-space-x-4 flex items-center justify-between pt-2 text-xl">
          <button
            type="button"
            className="border-tv-border bg-tv-card min-h-14 rounded-full border-2 px-7 disabled:opacity-40"
            disabled={browseLoading || result.from === 0}
            onClick={() => loadRooms(Math.max(0, result.from - 12))}
          >
            Previous
          </button>
          <span className="text-tv-muted">
            Page {Math.floor(result.from / 12) + 1} of{' '}
            {Math.ceil(result.total / 12)}
          </span>
          <button
            type="button"
            className="border-tv-border bg-tv-card min-h-14 rounded-full border-2 px-7 disabled:opacity-40"
            disabled={browseLoading || result.from + 12 >= result.total}
            onClick={() => loadRooms(result.from + 12)}
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}

const gridColumns = 3;
const spacerSlots = ['spacer-1', 'spacer-2'] as const;
