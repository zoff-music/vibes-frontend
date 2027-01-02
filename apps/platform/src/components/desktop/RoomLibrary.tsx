import {
  Link,
  type Router,
  useNavigation,
  useRevalidator,
  useRouter,
  useURLLocation,
} from '@kasperrt/smolter/preact';
import type { PlaylistItem, PublicRoomV3 } from '@vibes/models';
import { classNames, usePageVisibility, useRoomStore } from '@vibes/shared';
import {
  formatRoomQueueCount,
  getRoomLabels,
  splitRoomSections,
} from '@vibes/ui/shared';
import {
  LibraryIcon,
  type LibraryIconName,
  PauseIcon,
  PlayIcon,
  PlaylistItemArtwork,
  PublicRoomTile,
  roomTone,
} from '@vibes/ui/web';
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'preact/compat';
import { useDesktopUiStore } from '../../stores/desktopUiStore';
import { usePersistentPlayerStore } from '../../stores/persistentPlayerStore';
import {
  type LibraryRoom,
  useRoomLibraryStore,
} from '../../stores/roomLibraryStore';
import { useRoomPreviewStore } from '../../stores/roomPreviewStore';
import {
  type LibraryTab,
  libraryUrl,
  readLibrarySearch,
  savedLibraryPage,
} from '../../utils/librarySearch';
import { savedRooms } from '../../utils/roomLibrary';
import { RoomPagination } from '../rooms/RoomPagination';
import {
  focusRing,
  menuItem,
  menuSurface,
  toolActive,
  toolButton,
  toolIdle,
} from './desktopStyles';
import { useDismiss } from './useDismiss';
import { libraryRowRem, useLibraryWindow } from './useLibraryWindow';

interface RoomLibraryProps {
  saved: ReturnType<typeof savedLibraryPage> | null;
  rooms: PublicRoomV3[];
  publicTotal: number | null;
  totalRooms: number | null;
  error: string | null;
}

const emptyLibrary: LibraryRoom[] = [];
const countFormat = new Intl.NumberFormat('en-US');

function formatDiscoverCount(
  shown: number,
  publicTotal: number | null,
  totalRooms: number | null,
  searching: boolean,
): string {
  const publicCount = publicTotal ?? shown;
  const shownText = countFormat.format(shown);
  const publicText = countFormat.format(publicCount);

  if (searching) {
    if (publicCount > shown) {
      return `Showing ${shownText} of ${publicText} matching public rooms`;
    }
    return `${publicText} matching public ${publicCount === 1 ? 'room' : 'rooms'}`;
  }

  const publicPart =
    publicCount > shown
      ? `Showing ${shownText} of ${publicText} public`
      : `${publicText} public`;

  if (totalRooms !== null && totalRooms > publicCount) {
    return `${publicPart} · ${countFormat.format(totalRooms)} total`;
  }

  if (publicCount > shown) {
    return `${publicPart} rooms`;
  }

  return `${publicText} public ${publicCount === 1 ? 'room' : 'rooms'}`;
}

const pages: Record<
  LibraryTab,
  { title: string; description: string; empty: string; icon: LibraryIconName }
> = {
  discover: {
    title: 'Discover',
    description: '',
    empty: 'No public rooms match right now.',
    icon: 'discover',
  },
  recent: {
    title: 'Recent Rooms',
    description: 'Rooms you have joined on this device, newest first.',
    empty: 'Rooms you join will appear here.',
    icon: 'recent',
  },
  favourites: {
    title: 'Favourite Rooms',
    description: 'Rooms you’ve saved with the heart.',
    empty: 'Use the heart on any room to keep it here.',
    icon: 'favourite',
  },
  mine: {
    title: 'My Rooms',
    description: 'Rooms where you are signed in as an administrator.',
    empty: 'Create a room, or sign in as admin from Room Settings.',
    icon: 'mine',
  },
};

const relativeTime = new Intl.RelativeTimeFormat(undefined, {
  numeric: 'auto',
});

function visitedLabel(visitedAt: number) {
  if (!visitedAt) return 'Saved';
  const minutes = Math.round((visitedAt - Date.now()) / 60_000);
  if (minutes > -1) return 'Just now';
  if (minutes > -60) return relativeTime.format(minutes, 'minute');
  if (minutes > -1440) {
    return relativeTime.format(Math.round(minutes / 60), 'hour');
  }
  return relativeTime.format(Math.round(minutes / 1440), 'day');
}

type Row = Pick<LibraryRoom, 'id' | 'name' | 'roomType'> & {
  listenerCount?: number;
  playlistItemCount?: number;
  visitedAt?: number;
  currentPlaylistItem?: PlaylistItem | null;
  isPlaying?: boolean;
};

export function RoomLibrary({
  saved,
  rooms,
  publicTotal,
  totalRooms,
  error,
}: RoomLibraryProps) {
  const location = useURLLocation();
  const search = useMemo(
    () => readLibrarySearch(location.href),
    [location.href],
  );
  const stored = useRoomLibraryStore((state) => state.rooms);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => setHydrated(true), []);

  const library = hydrated ? stored : emptyLibrary;
  const libraryMap = useMemo(() => {
    const byId = new Map<string, LibraryRoom>();
    for (const room of library) byId.set(room.id, room);
    return byId;
  }, [library]);

  const page = pages[search.tab];
  const isDiscover = search.tab === 'discover';
  const visible = usePageVisibility();
  const navigation = useNavigation();
  const router = useRouter<Router>();
  const revalidate = useRevalidator();
  const pending = navigation.location?.pathname === '/library';
  const local = useMemo(() => {
    if (isDiscover || !hydrated) return saved;
    return savedLibraryPage(search, savedRooms(library));
  }, [isDiscover, hydrated, library, search, saved]);
  const from = local?.from ?? search.from;
  const total = local?.total ?? publicTotal ?? 0;
  const ids = local?.entries.map((room) => room.id).join(',');
  const loadedIds = saved?.entries.map((room) => room.id).join(',');

  // A favourite can be removed while this page is open. Refill just this
  // page, and only refresh its activity while the library is visible.
  useEffect(() => {
    if (!visible || pending || !ids) return;
    if (ids !== loadedIds) {
      void revalidate({ route: '/library' });
      return;
    }
    const timer = window.setInterval(
      () => void revalidate({ route: '/library' }),
      60_000,
    );
    return () => window.clearInterval(timer);
  }, [ids, loadedIds, visible, pending, revalidate]);

  const rows: Row[] = useMemo(() => {
    if (!local) return rooms;
    const details = new Map(rooms.map((room) => [room.id, room]));
    return local.entries.map((room) => ({
      ...room,
      ...details.get(room.id),
      visitedAt: libraryMap.get(room.id)?.visitedAt ?? 0,
    }));
  }, [local, rooms, libraryMap]);

  const { featured: liveFeatured, remaining: listRows } = useMemo(
    () =>
      isDiscover && from === 0 && !search.q
        ? splitRoomSections(rows, true)
        : { featured: [], remaining: rows },
    [isDiscover, rows, search.q, from],
  );

  const { list, range } = useLibraryWindow(listRows.length);
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const visibleRows = useMemo(() => {
    const visible = listRows
      .slice(range.start, range.end)
      .map((row, offset) => ({
        row,
        index: range.start + offset,
      }));
    // Keep keyboard focus and open menus alive when scrolled off screen.
    if (focusedId && !visible.some(({ row }) => row.id === focusedId)) {
      const index = listRows.findIndex((row) => row.id === focusedId);
      const row = listRows[index];
      if (row && index < range.start) visible.unshift({ row, index });
      else if (row) visible.push({ row, index });
    }
    return visible;
  }, [listRows, range, focusedId]);
  const playing = useSomethingPlaying();

  return (
    <main className="mx-auto w-full max-w-6xl px-7 pt-6 pb-10">
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
        <div className="min-w-0">
          <h1 className="font-pixel text-theme text-xl normal-case">
            {page.title}
          </h1>
          {page.description && (
            <p className="text-theme-muted text-ui mt-1">{page.description}</p>
          )}
        </div>
        {rows.length > 0 && (
          <span className="text-theme-muted text-xs tabular-nums">
            {isDiscover
              ? formatDiscoverCount(
                  rows.length,
                  publicTotal,
                  totalRooms,
                  Boolean(search.q),
                )
              : `${total} ${total === 1 ? 'room' : 'rooms'} · Saved on this device`}
          </span>
        )}
      </div>

      {error && (
        <p
          role="alert"
          className="border-theme bg-theme-surface mb-5 flex items-center justify-between gap-3 rounded-lg border px-4 py-3 text-sm"
        >
          {error}
          <Link
            to={libraryUrl(search, from)}
            reloadDocument
            className={classNames(
              'font-pixel rounded text-xs text-cyan-800 dark:text-secondary',
              focusRing,
            )}
          >
            Retry
          </Link>
        </p>
      )}

      {liveFeatured.length > 0 && (
        <section aria-label="Live now" className="mb-5">
          <h2 className="text-theme mb-2.5 font-sans text-sm font-semibold tracking-normal normal-case">
            Live now
          </h2>
          <div className="grid grid-cols-3 gap-3">
            {liveFeatured.map((row) => (
              <LiveRoomCard
                key={row.id}
                playing={playing}
                row={row}
                item={row.currentPlaylistItem ?? null}
                admin={Boolean(libraryMap.get(row.id)?.admin)}
                favourite={Boolean(libraryMap.get(row.id)?.favourite)}
              />
            ))}
          </div>
        </section>
      )}

      {listRows.length > 0 && (
        <section aria-label={page.title}>
          <div
            aria-hidden="true"
            className={classNames(
              'border-theme text-theme-subtle bg-theme sticky top-13 z-10 grid h-8 items-center gap-3 border-b px-3 text-caption font-semibold tracking-wider uppercase',
              isDiscover
                ? 'desktop-library-row-discover'
                : 'desktop-library-row-saved',
            )}
          >
            <span>Room</span>
            <span className="hidden sm:block">Now Playing</span>
            {isDiscover && (
              <>
                <span className="text-right">Live</span>
                <span className="hidden text-right md:block">Queue</span>
              </>
            )}
            {!isDiscover && <span className="text-right">Last visited</span>}
            <span className="sr-only">Actions</span>
          </div>
          <ul
            ref={list}
            className="relative mt-1"
            style={{ height: `${listRows.length * libraryRowRem - 0.125}rem` }}
            onFocusIn={(event) => {
              const target = event.target;
              if (target instanceof Element)
                setFocusedId(target.closest('li')?.dataset.roomId ?? null);
            }}
            onFocusOut={(event) => {
              if (
                !(
                  event.relatedTarget instanceof Node &&
                  event.currentTarget.contains(event.relatedTarget)
                )
              )
                setFocusedId(null);
            }}
          >
            {visibleRows.map(({ row, index }) => (
              <LibraryRow
                key={row.id}
                index={index}
                total={listRows.length}
                playing={playing}
                row={row}
                item={row.currentPlaylistItem ?? null}
                isDiscover={isDiscover}
                admin={Boolean(libraryMap.get(row.id)?.admin)}
                favourite={Boolean(libraryMap.get(row.id)?.favourite)}
              />
            ))}
          </ul>
        </section>
      )}

      <RoomPagination
        from={from}
        total={total}
        pending={pending}
        resetScroll
        onIntent={(target) => void router.prefetch(libraryUrl(search, target))}
        href={(target) => libraryUrl(search, target)}
      />
      {!rows.length && !error && (
        <div className="flex flex-col items-center px-8 py-20 text-center">
          <span
            aria-hidden="true"
            className="border-theme bg-theme-surface text-theme-muted flex size-12 items-center justify-center rounded-xl border"
          >
            <LibraryIcon name={page.icon} className="size-6" />
          </span>
          <h2 className="font-pixel text-theme mt-4 text-sm normal-case">
            {search.q || search.roomType
              ? 'No matching rooms'
              : 'Nothing here yet'}
          </h2>
          <p className="text-theme-muted text-ui mt-1 max-w-sm leading-5">
            {search.q || search.roomType
              ? 'Try another name or room type.'
              : page.empty}
          </p>
          {!isDiscover && (
            <Link
              to="/library?tab=discover"
              className={classNames(
                'font-pixel mt-4 rounded text-xs text-cyan-800 dark:text-secondary',
                focusRing,
              )}
            >
              Discover rooms <span aria-hidden="true">→</span>
            </Link>
          )}
        </div>
      )}
    </main>
  );
}

interface LiveRoomCardProps {
  playing: boolean;
  row: Row;
  item: PlaylistItem | null;
  admin: boolean;
  favourite: boolean;
}

const LiveRoomCard = React.memo(function LiveRoomCard({
  playing,
  row,
  item,
  admin,
  favourite,
}: LiveRoomCardProps) {
  return (
    <PublicRoomTile
      room={{ ...row, currentPlaylistItem: item }}
      variant="featured"
      adminBadge={admin}
      favourite={favourite}
      onToggleFavourite={() =>
        useRoomLibraryStore.getState().toggleFavourite(row)
      }
      {...(!playing && {
        onPreview: () => useRoomPreviewStore.getState().toggle(row),
      })}
      previewControl={
        <PreviewButton
          playing={playing}
          row={row}
          className="absolute top-2 right-2 size-9 rounded-full bg-black/70 text-white opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 hover:bg-black/85 focus-visible:opacity-100"
          activeClassName="opacity-100"
        />
      }
    />
  );
});

/**
 * True while a room plays anywhere: in this window, in the in-app mini player
 * or in the floating player window. A preview would then run a second player
 * against it, so rooms are joined instead.
 */
function useSomethingPlaying() {
  const floatingRoomId = useDesktopUiStore((state) => state.floatingRoom?.id);
  const activeRoomId = usePersistentPlayerStore((state) => state.activeRoomId);
  const currentRoomId = useRoomStore((state) => state.room?.id);
  return Boolean(floatingRoomId ?? activeRoomId ?? currentRoomId);
}

interface RoomLinkProps {
  playing: boolean;
  row: Row;
  className?: string;
}

// The room name stretches over its whole row or card. Space previews the room,
// like Quick Look in Finder.
function RoomLink({ row, className, playing }: RoomLinkProps) {
  return (
    <Link
      to={`/${encodeURIComponent(row.id)}`}
      prefetch="intent"
      onKeyDown={(event) => {
        if (event.key !== ' ' || playing) return;
        event.preventDefault();
        useRoomPreviewStore.getState().toggle(row);
      }}
      className={classNames(
        'font-pixel text-theme focus-visible:after:ring-secondary block truncate rounded normal-case outline-none after:absolute after:inset-0 focus-visible:after:ring-2',
        className,
      )}
    >
      {row.name}
    </Link>
  );
}

interface PreviewButtonProps {
  playing: boolean;
  row: Row;
  className: string;
  activeClassName: string;
}

function PreviewButton({
  playing,
  row,
  className,
  activeClassName,
}: PreviewButtonProps) {
  const previewing = useRoomPreviewStore((state) => state.room?.id === row.id);

  // While a room plays (here or in the floating player), clicking a room
  // joins it through the row link instead of starting a second player.
  if (playing && !previewing) return null;

  return (
    <button
      type="button"
      aria-label={
        previewing ? `Stop previewing ${row.name}` : `Preview ${row.name}`
      }
      title={previewing ? 'Stop preview' : 'Preview without joining (Space)'}
      aria-pressed={previewing}
      onClick={() => useRoomPreviewStore.getState().toggle(row)}
      className={classNames(
        'inline-flex shrink-0 items-center justify-center transition',
        focusRing,
        className,
        previewing && activeClassName,
      )}
    >
      {previewing && <PauseIcon className="size-3.5" />}
      {!previewing && <PlayIcon className="size-3.5" />}
    </button>
  );
}

interface LibraryRowProps extends LiveRoomCardProps {
  isDiscover: boolean;
  index: number;
  total: number;
}

const LibraryRow = React.memo(function LibraryRow({
  index,
  total,
  playing,
  row,
  item,
  isDiscover,
  admin,
  favourite,
}: LibraryRowProps) {
  const [menu, setMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const closeMenu = useCallback(() => setMenu(false), []);
  useDismiss(menuRef, menu, closeMenu);
  const isLive = (row.listenerCount ?? 0) > 0;
  const idleLabel =
    !isDiscover && row.playlistItemCount !== undefined
      ? formatRoomQueueCount(row.roomType, row.playlistItemCount)
      : row.roomType === 'WATCH'
        ? 'Watch room'
        : 'Music room';
  const listenerLabel =
    isDiscover &&
    `${row.listenerCount} ${getRoomLabels(row.roomType).activity}`;

  return (
    <li
      data-room-id={row.id}
      aria-posinset={index + 1}
      aria-setsize={total}
      style={{ top: `${index * libraryRowRem}rem` }}
      className={classNames(
        'group hover:bg-theme-hover focus-within:bg-theme-hover absolute inset-x-0 grid h-14 items-center gap-3 rounded-lg px-3 transition-colors [overflow-anchor:none]',
        isDiscover
          ? 'desktop-library-row-discover'
          : 'desktop-library-row-saved',
        menu && 'bg-theme-hover z-20',
      )}
    >
      <span className="flex min-w-0 items-center gap-3">
        <span className="relative size-10 shrink-0 overflow-hidden rounded-md">
          {item && (
            <PlaylistItemArtwork
              thumbnailUrl={item.thumbnailUrl}
              width={80}
              height={80}
              loading="lazy"
              className="size-full object-cover"
            />
          )}
          {!item && (
            <span
              aria-hidden="true"
              className={classNames(
                'flex size-full items-center justify-center',
                roomTone(row.roomType),
              )}
            >
              <LibraryIcon
                name={row.roomType === 'WATCH' ? 'watch' : 'music'}
                className="size-4"
              />
            </span>
          )}
          <PreviewButton
            playing={playing}
            row={row}
            className="absolute inset-0 z-10 bg-black/55 text-white opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 focus-visible:opacity-100"
            activeClassName="opacity-100"
          />
        </span>
        <span className="flex min-w-0 items-center gap-2">
          <RoomLink
            playing={playing}
            row={row}
            className="text-ui font-medium after:rounded-lg"
          />
          {admin && (
            <span className="bg-primary/14 dark:text-primary-light text-2xs shrink-0 rounded px-1.5 py-0.5 font-medium text-pink-700">
              Admin
            </span>
          )}
        </span>
      </span>

      <span className="hidden min-w-0 sm:block">
        {item && (
          <>
            <span
              title={item.title}
              className="text-theme text-ui block truncate"
            >
              {item.title}
            </span>
            <span className="text-theme-muted text-caption block truncate">
              {item.publisher || 'Unknown artist'}
            </span>
          </>
        )}
        {!item && (
          <span className="text-theme-subtle text-xs">{idleLabel}</span>
        )}
      </span>

      {isDiscover && (
        <>
          <span
            className={classNames(
              'flex items-center justify-end gap-1.5 truncate text-xs tabular-nums',
              isLive
                ? 'font-medium text-cyan-800 dark:text-secondary'
                : 'text-theme-subtle',
            )}
          >
            {isLive && (
              <span
                aria-hidden="true"
                className="bg-secondary size-1.5 shrink-0 rounded-full"
              />
            )}
            {isLive && listenerLabel}
            {!isLive && <span className="sr-only">{listenerLabel}</span>}
            {!isLive && <span aria-hidden="true">—</span>}
          </span>
          <span className="text-theme-muted hidden truncate text-right text-xs tabular-nums md:block">
            {formatRoomQueueCount(row.roomType, row.playlistItemCount ?? 0)}
          </span>
        </>
      )}

      {!isDiscover && (
        <span className="text-theme-muted truncate text-right text-xs tabular-nums">
          {visitedLabel(row.visitedAt ?? 0)}
        </span>
      )}

      <span className="relative z-10 flex justify-end gap-0.5">
        <button
          type="button"
          aria-label={`${favourite ? 'Unfavourite' : 'Favourite'} ${row.name}`}
          title={favourite ? 'Remove from Favourites' : 'Add to Favourites'}
          aria-pressed={favourite}
          onClick={() => useRoomLibraryStore.getState().toggleFavourite(row)}
          className={classNames(
            toolButton,
            favourite ? toolActive : toolIdle,
            !favourite &&
              'opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 focus-visible:opacity-100',
          )}
        >
          <LibraryIcon name={favourite ? 'favouriteFilled' : 'favourite'} />
        </button>
        {!isDiscover && (
          <div ref={menuRef} className="relative">
            <button
              type="button"
              aria-label={`More options for ${row.name}`}
              aria-haspopup="menu"
              aria-expanded={menu}
              onClick={() => setMenu(!menu)}
              className={classNames(
                toolButton,
                toolIdle,
                !menu &&
                  'opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 focus-visible:opacity-100',
              )}
            >
              <LibraryIcon name="more" />
            </button>
            {menu && (
              <div
                role="menu"
                aria-label={`${row.name} options`}
                className={classNames(
                  menuSurface,
                  'top-full right-0 mt-1 w-48',
                )}
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    closeMenu();
                    useRoomLibraryStore.getState().forget(row.id);
                  }}
                  className={menuItem}
                >
                  Remove from Library
                </button>
              </div>
            )}
          </div>
        )}
      </span>
    </li>
  );
});

const skeletonRows = Array.from({ length: 9 }, (_, index) => index);

/**
 * The library while Discover's rooms load: the page heading and columns are
 * known up front, so only the network-backed rows are placeholders.
 */
export function RoomLibrarySkeleton() {
  const location = useURLLocation();
  const search = readLibrarySearch(location.href);
  const page = pages[search.tab];
  const isDiscover = search.tab === 'discover';

  return (
    <main aria-busy="true" className="mx-auto w-full max-w-6xl px-7 pt-6 pb-10">
      <div className="mb-6 min-w-0">
        <h1 className="font-pixel text-theme text-xl normal-case">
          {page.title}
        </h1>
        {page.description && (
          <p className="text-theme-muted text-ui mt-1">{page.description}</p>
        )}
      </div>
      <div
        aria-hidden="true"
        className={classNames(
          'border-theme text-theme-subtle grid h-8 items-center gap-3 border-b px-3 text-caption font-semibold tracking-wider uppercase',
          isDiscover
            ? 'desktop-library-row-discover'
            : 'desktop-library-row-saved',
        )}
      >
        <span>Room</span>
        <span className="hidden sm:block">Now Playing</span>
        {isDiscover && (
          <>
            <span className="text-right">Live</span>
            <span className="hidden text-right md:block">Queue</span>
          </>
        )}
        {!isDiscover && <span className="text-right">Last visited</span>}
      </div>
      <ul aria-hidden="true" className="mt-1 space-y-0.5">
        {skeletonRows.map((row) => (
          <li
            key={row}
            className={classNames(
              'grid h-14 items-center gap-3 px-3',
              isDiscover
                ? 'desktop-library-row-discover'
                : 'desktop-library-row-saved',
            )}
          >
            <span className="flex min-w-0 items-center gap-3">
              <span className="bg-theme-hover size-10 shrink-0 animate-pulse rounded-md" />
              <span className="bg-theme-hover h-3 w-24 animate-pulse rounded" />
            </span>
            <span className="hidden min-w-0 space-y-1.5 sm:block">
              <span className="bg-theme-hover block h-3 w-3/4 animate-pulse rounded" />
              <span className="bg-theme-hover block h-2.5 w-1/3 animate-pulse rounded" />
            </span>
            <span className="bg-theme-hover ml-auto h-3 w-16 animate-pulse rounded" />
          </li>
        ))}
      </ul>
    </main>
  );
}
