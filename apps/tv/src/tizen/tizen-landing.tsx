import {
  generatedPlaylistPromptMaxLength,
  limitRoomEntry,
  roomNameMaxLength,
} from '@vibes/models';
import { classNames } from '@vibes/shared';
import { PUBLIC_ROOM_PAGE_SIZE } from '@vibes/shared/constants';
import { useRoomSuggestionSearch } from '@vibes/shared/use-room-suggestion-search';
import { chunkItems, getRoomLabels } from '@vibes/ui/shared';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/compat';
import { useGenerationMessage } from '@/hooks/use-generation-message';
import { useTvLibrary } from '@/hooks/use-tv-library';
import { loadRoomSuggestions } from '@/requests/load-room-suggestions';
import { TizenRoomSuggestions } from '@/tizen/tizen-room-suggestions';
import {
  formatTvNowPlaying,
  type RecentTvRoom,
  type TvRoomTypeFilter,
} from '@/utils/recent-rooms';
import { getTvRoomEntry } from '@/utils/room-entry';
import zoffLogo from '../../assets/icon.png';

interface TizenLandingProps {
  roomType: TvRoomTypeFilter;
  error: string;
  isAIMode: boolean;
  loading: boolean;
  onChangeRoomType: (roomType: TvRoomTypeFilter) => void;
  onJoinRoom: (id: string) => void;
  onGenerateRoom: (value: string) => void;
  onJoinOrCreateRoom: (value: string) => void;
  onToggleAIMode: () => void;
  recentRooms: RecentTvRoom[];
}

export function TizenLanding({
  roomType,
  error,
  isAIMode,
  loading,
  onChangeRoomType,
  onJoinRoom,
  onGenerateRoom,
  onJoinOrCreateRoom,
  onToggleAIMode,
  recentRooms,
}: TizenLandingProps) {
  const [composerOpen, setComposerOpen] = useState(false);
  const [value, setValue] = useState('');
  const cardGridRef = useRef<HTMLDivElement>(null);
  const discoverRef = useRef<HTMLButtonElement>(null);
  const initialFocus = useRef(true);
  const focusPage = useRef<{ target: number; trigger: Element | null } | null>(
    null,
  );
  const suggestions = useRoomSuggestionSearch(
    value,
    composerOpen && !isAIMode,
    loadRoomSuggestions,
  );
  const [
    {
      activeTab,
      cards,
      query,
      from,
      totalCount,
      error: libraryError,
      loading: browseLoading,
    },
    {
      selectTab,
      search,
      setQuery,
      goToPage: loadPage,
      prefetchTab,
      prefetchType,
      prefetchPage,
    },
  ] = useTvLibrary(roomType, recentRooms);
  useEffect(() => {
    discoverRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!initialFocus.current || browseLoading) return;
    initialFocus.current = false;
    // Don't steal focus if the viewer already started using the remote.
    if (
      activeTab !== 'discover' ||
      document.activeElement !== discoverRef.current
    )
      return;
    cardGridRef.current?.querySelector<HTMLButtonElement>('button')?.focus();
  }, [activeTab, browseLoading]);

  const goToPage = (target: number) => {
    focusPage.current = { target, trigger: document.activeElement };
    loadPage(target);
  };

  useLayoutEffect(() => {
    if (browseLoading || focusPage.current?.target !== from) return;
    const { trigger } = focusPage.current;
    focusPage.current = null;
    // The disabled pager can lose focus before or after the new cards mount.
    if (
      document.activeElement !== trigger &&
      document.activeElement !== document.body
    )
      return;
    cardGridRef.current?.querySelector<HTMLButtonElement>('button')?.focus();
  }, [browseLoading, from]);

  const roomRows = chunkItems(cards, gridColumns);
  const generationMessage = useGenerationMessage(isAIMode && loading);

  const submit = () => {
    if (loading || !value.trim()) return;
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
    if (isAIMode !== ai) {
      setValue((current) => limitRoomEntry(current, ai));
      onToggleAIMode();
    }
    setComposerOpen(true);
  };

  const { placeholder, submitLabel } = getTvRoomEntry(
    roomType,
    isAIMode,
    loading,
    generationMessage,
  );

  return (
    <div className="tv-space-y-6 relative mx-auto flex h-full max-w-7xl flex-col overflow-y-auto px-14 py-9 2xl:max-w-none">
      <header className="flex items-center justify-between">
        <div className="tv-space-x-4 flex items-center">
          <img
            src={zoffLogo}
            alt=""
            className="size-16 shrink-0 rounded-full"
          />
          <div>
            <h1 className="text-4xl font-bold">Zoff</h1>
          </div>
        </div>

        <div className="tv-space-x-3 flex items-center">
          <button
            ref={discoverRef}
            type="button"
            aria-pressed={activeTab === 'discover'}
            onFocus={() => prefetchTab('discover')}
            onPointerEnter={() => prefetchTab('discover')}
            onClick={() => selectTab('discover')}
            className="border-tv-border bg-tv-surface rounded-xl border-2 px-5 py-3 text-xl"
          >
            Discover
          </button>
          <button
            type="button"
            aria-pressed={activeTab === 'recent'}
            onFocus={() => prefetchTab('recent')}
            onPointerEnter={() => prefetchTab('recent')}
            onClick={() => selectTab('recent')}
            className="border-tv-border bg-tv-surface rounded-xl border-2 px-5 py-3 text-xl"
          >
            {recentRooms.length > 0
              ? `Recent (${recentRooms.length})`
              : 'Recent'}
          </button>
          <button
            type="button"
            aria-pressed={activeTab === 'browse'}
            onFocus={() => prefetchTab('browse')}
            onPointerEnter={() => prefetchTab('browse')}
            onClick={() => selectTab('browse')}
            className="border-tv-border bg-tv-surface rounded-xl border-2 px-5 py-3 text-xl"
          >
            Browse
          </button>
        </div>

        <div className="tv-space-x-3 flex items-center">
          <button
            type="button"
            aria-pressed={composerOpen && !isAIMode}
            onClick={() => openComposer(false)}
            className="border-tv-border bg-tv-surface rounded-xl border-2 px-5 py-3 text-xl"
          >
            <span aria-hidden="true">+</span> Join or create
          </button>
          <button
            type="button"
            aria-pressed={composerOpen && isAIMode}
            onClick={() => openComposer(true)}
            className={classNames(
              'rounded-xl border-2 px-5 py-3 text-xl',
              composerOpen && isAIMode
                ? 'border-primary bg-primary text-tv-background'
                : 'border-tv-border bg-tv-surface',
            )}
          >
            <span aria-hidden="true">✦</span> Generate with AI
          </button>
        </div>
      </header>

      {composerOpen && (
        <div className="relative z-30" data-room-entry={suggestions.length > 0}>
          <form
            aria-label="Room entry"
            className="tv-space-x-4 border-tv-border bg-tv-card flex items-center rounded-3xl border-2 px-6 py-4"
            onSubmit={(event) => {
              event.preventDefault();
              submit();
            }}
          >
            <input
              autoFocus
              aria-label={isAIMode ? 'Playlist description' : 'Room name'}
              className="border-tv-border bg-tv-surface min-h-16 min-w-0 flex-1 rounded-full border-2 px-6 pt-2 pb-3 text-2xl"
              onInput={(event) => setValue(event.currentTarget.value)}
              placeholder={placeholder}
              maxLength={
                isAIMode ? generatedPlaylistPromptMaxLength : roomNameMaxLength
              }
              value={value}
            />
            <button
              className="border-primary bg-primary text-tv-background min-h-16 rounded-full border-2 px-8 text-2xl disabled:opacity-40"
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
            onSelect={(room) => onJoinRoom(room.id)}
          />
        </div>
      )}

      {activeTab === 'browse' && (
        <form
          className="tv-space-x-4 border-tv-border bg-tv-card flex items-center rounded-3xl border-2 px-6 py-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (!browseLoading) search();
          }}
        >
          <input
            aria-label="Search public rooms"
            enterKeyHint="search"
            placeholder="Search public rooms by name…"
            value={query}
            maxLength={roomNameMaxLength}
            onInput={(event) => setQuery(event.currentTarget.value)}
            className="border-tv-border bg-tv-surface min-h-16 min-w-0 flex-1 rounded-full border-2 px-6 pt-2 pb-3 text-2xl"
          />
          <button
            type="submit"
            disabled={browseLoading}
            className="border-primary bg-primary text-tv-background min-h-16 rounded-full border-2 px-8 text-2xl disabled:opacity-40"
          >
            {browseLoading ? 'Searching…' : 'Search'}
          </button>
        </form>
      )}

      <div className="flex items-center justify-between">
        <div className="tv-space-x-3 flex items-center">
          <h2 className="text-2xl font-bold">
            {activeTab === 'discover'
              ? 'Public rooms'
              : activeTab === 'recent'
                ? 'Recent rooms'
                : 'Browse rooms'}
          </h2>
          {totalCount > 0 && (
            <span className="text-tv-muted text-lg">
              {cards.length < totalCount
                ? `${cards.length} of ${totalCount}`
                : totalCount}
            </span>
          )}
        </div>

        <nav aria-label="Filter room type" className="tv-space-x-3 flex">
          <button
            type="button"
            onFocus={() => prefetchType('ALL')}
            onPointerEnter={() => prefetchType('ALL')}
            onClick={() => onChangeRoomType('ALL')}
            aria-pressed={roomType === 'ALL'}
            className="border-tv-border bg-tv-surface rounded-full border-2 px-5 py-2 text-lg"
          >
            All
          </button>
          <button
            type="button"
            onFocus={() => prefetchType('MUSIC')}
            onPointerEnter={() => prefetchType('MUSIC')}
            onClick={() => onChangeRoomType('MUSIC')}
            aria-pressed={roomType === 'MUSIC'}
            className="border-tv-border bg-tv-surface rounded-full border-2 px-5 py-2 text-lg"
          >
            Music
          </button>
          <button
            type="button"
            onFocus={() => prefetchType('WATCH')}
            onPointerEnter={() => prefetchType('WATCH')}
            onClick={() => onChangeRoomType('WATCH')}
            aria-pressed={roomType === 'WATCH'}
            className="border-tv-border bg-tv-surface rounded-full border-2 px-5 py-2 text-lg"
          >
            Watch
          </button>
        </nav>
      </div>

      {error && (
        <p
          role="alert"
          className="border-primary/40 bg-tv-card text-primary rounded-2xl border-2 px-6 py-4 text-xl"
        >
          {error}
        </p>
      )}
      {(browseLoading || loading) && cards.length === 0 && (
        <p className="text-tv-muted text-xl">Loading rooms…</p>
      )}
      {!browseLoading && libraryError && (
        <p className="text-primary text-xl">{libraryError}</p>
      )}

      <div className="tv-space-y-6 flex flex-col" ref={cardGridRef}>
        {!browseLoading &&
          !loading &&
          !error &&
          !libraryError &&
          cards.length === 0 && (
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
                  : 'Select Join or create or Generate with AI above to start a room.'}
              </p>
            </div>
          )}

        {roomRows.map((row) => (
          <div
            className="tv-space-x-6 flex"
            key={row.map((room) => room.id).join(':')}
          >
            {row.map((room) => {
              const currentItem = room.currentPlaylistItem ?? null;
              const labels = getRoomLabels(room.roomType);

              return (
                <button
                  key={room.id}
                  type="button"
                  disabled={loading || browseLoading}
                  aria-label={`Join ${room.name}`}
                  onClick={() => onJoinRoom(room.id)}
                  className="border-tv-border bg-tv-card flex min-w-0 flex-1 flex-col overflow-hidden rounded-2xl border-2 p-0 text-left"
                >
                  <div className="relative h-40 w-full overflow-hidden bg-black 2xl:h-52">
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
                    {Boolean(room.listenerCount) && (
                      <span className="tv-space-x-2 absolute top-3 left-3 inline-flex items-center rounded-full bg-black/80 px-3.5 py-1 text-base text-white">
                        <span className="bg-accent size-2 rounded-full" />
                        <span>
                          {room.listenerCount} {labels.activity}
                        </span>
                      </span>
                    )}
                  </div>
                  <div className="w-full px-5 py-4">
                    <div className="tv-space-x-3 flex items-center justify-between">
                      <strong className="min-w-0 truncate text-2xl">
                        {room.name}
                      </strong>
                      <span
                        className={classNames(
                          'shrink-0 text-base',
                          room.roomType === 'WATCH'
                            ? 'text-accent'
                            : 'text-pink-300',
                        )}
                      >
                        {room.roomType === 'WATCH' ? 'Watch' : 'Music'}
                      </span>
                    </div>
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

      {totalCount > PUBLIC_ROOM_PAGE_SIZE && (
        <div className="tv-space-x-4 flex items-center justify-between pt-2 text-xl">
          <button
            type="button"
            className="border-tv-border bg-tv-card min-h-14 rounded-full border-2 px-7 disabled:opacity-40"
            disabled={browseLoading || from === 0}
            onFocus={() => prefetchPage(from - PUBLIC_ROOM_PAGE_SIZE)}
            onPointerMove={() => prefetchPage(from - PUBLIC_ROOM_PAGE_SIZE)}
            onClick={() => goToPage(from - PUBLIC_ROOM_PAGE_SIZE)}
          >
            Previous
          </button>
          <span className="text-tv-muted">
            Page {Math.floor(from / PUBLIC_ROOM_PAGE_SIZE) + 1} of{' '}
            {Math.ceil(totalCount / PUBLIC_ROOM_PAGE_SIZE)}
          </span>
          <button
            type="button"
            className="border-tv-border bg-tv-card min-h-14 rounded-full border-2 px-7 disabled:opacity-40"
            disabled={
              browseLoading || from + PUBLIC_ROOM_PAGE_SIZE >= totalCount
            }
            onFocus={() => prefetchPage(from + PUBLIC_ROOM_PAGE_SIZE)}
            onPointerMove={() => prefetchPage(from + PUBLIC_ROOM_PAGE_SIZE)}
            onClick={() => goToPage(from + PUBLIC_ROOM_PAGE_SIZE)}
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
