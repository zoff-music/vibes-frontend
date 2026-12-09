import { Link, useNavigate, useURLLocation } from '@kasperrt/smolter/preact';
import type { RoomType } from '@vibes/models';
import { classNames, useRoomStore } from '@vibes/shared';
import { getRoomLabels } from '@vibes/ui/shared';
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  CloseIcon,
  ExplicitBadge,
  PlusIcon,
  SearchIcon,
  ShareIcon,
} from '@vibes/ui/web';
import { useEffect, useRef, useState } from 'preact/compat';
import { useDesktopUiStore } from '../../stores/desktopUiStore';
import { useRoomLibraryStore } from '../../stores/roomLibraryStore';
import {
  type LibrarySearch,
  libraryUrl,
  readLibrarySearch,
} from '../../utils/librarySearch';
import {
  focusRing,
  toolActive,
  toolButton,
  toolButtonActive,
  toolIdle,
} from './desktopStyles';
import { LibraryIcon } from './LibraryIcon';
import { roomTone } from './roomTone';

export const desktopSearchId = 'desktop-search';
export const desktopAddFieldId = 'desktop-add-field';

/** Asks the mounted room for its Share or More menu, anchored to a button. */
function roomMenu(menu: 'share' | 'more', anchor: Element) {
  window.dispatchEvent(
    new CustomEvent('zoff-room-menu', { detail: { menu, anchor } }),
  );
}

const typeFilters: readonly [RoomType | null, string][] = [
  [null, 'All'],
  ['MUSIC', 'Music'],
  ['WATCH', 'Watch'],
];

interface DesktopToolbarProps {
  sidebar: boolean;
  hydrated: boolean;
  onShowSidebar: () => void;
}

export function DesktopToolbar({
  sidebar,
  hydrated,
  onShowSidebar,
}: DesktopToolbarProps) {
  const location = useURLLocation();
  const room = useRoomStore((state) => state.room);
  const usersCount = useRoomStore((state) => state.usersCount);
  const hasLiveUsersCount = useRoomStore((state) => state.hasLiveUsersCount);
  const inspectorOpen = useDesktopUiStore((state) => state.inspectorOpen);
  const rooms = useRoomLibraryStore((state) => state.rooms);
  const toggleFavourite = useRoomLibraryStore((state) => state.toggleFavourite);

  const onLibrary = location.pathname === '/library';
  const onCreate = location.pathname === '/rooms/create';
  const onPreferences = location.pathname === '/preferences';
  // The room keeps playing on other pages; its toolbar only shows on its own.
  const roomBase = room ? `/${encodeURIComponent(room.id)}` : null;
  const inRoom = Boolean(
    roomBase &&
      (location.pathname === roomBase ||
        location.pathname.startsWith(`${roomBase}/`)),
  );
  const search = readLibrarySearch(location.href);
  const favourite =
    hydrated && rooms.some((entry) => entry.id === room?.id && entry.favourite);

  const encodedRoomId = room ? encodeURIComponent(room.id) : '';
  const pathname = location.pathname;
  const shareOpen =
    inRoom &&
    (pathname.endsWith('/share') || pathname.endsWith('/share/embed'));
  const settingsOpen = inRoom && pathname.endsWith('/settings');
  const addOpen = inRoom && pathname.endsWith('/add');
  const roomLabels = room ? getRoomLabels(room.roomType) : null;
  const listenerCount =
    hasLiveUsersCount || usersCount > 0
      ? usersCount
      : typeof room?.userCount === 'number'
        ? room.userCount
        : null;

  const preserveInspectorPrefix = () => {
    if (!room) return '';
    const base = `/${encodedRoomId}`;
    const rest = pathname.startsWith(`${base}/`)
      ? pathname.slice(base.length + 1)
      : '';
    if (rest === 'chat' || rest.startsWith('chat/')) return '/chat';
    if (rest === 'people' || rest.startsWith('people/')) return '/people';
    return '';
  };

  const peopleOpen =
    inRoom && inspectorOpen && preserveInspectorPrefix() === '/people';

  const roomPanelHref = (panel: string) => {
    const prefix = preserveInspectorPrefix();
    return `/${encodedRoomId}${prefix}${panel ? `/${panel}` : ''}${location.search}`;
  };

  return (
    <header
      className={classNames(
        'desktop-drag desktop-toolbar border-theme bg-theme sticky top-0 z-30 flex h-13 shrink-0 items-center gap-1.5 border-b pr-3.5',
        sidebar && 'pl-3.5',
        !sidebar && 'pl-21',
      )}
    >
      {!sidebar && (
        <button
          type="button"
          aria-label="Show sidebar"
          title="Show sidebar (⇧⌘L)"
          onClick={onShowSidebar}
          className={classNames(toolButton, toolIdle)}
        >
          <LibraryIcon name="sidebar" />
        </button>
      )}

      <div className="flex items-center gap-0.5">
        <button
          type="button"
          aria-label="Back"
          title="Back (⌘[)"
          onClick={() => window.history.back()}
          className={classNames(toolButton, toolIdle)}
        >
          <ChevronLeftIcon className="size-4" />
        </button>
        <button
          type="button"
          aria-label="Forward"
          title="Forward (⌘])"
          onClick={() => window.history.forward()}
          className={classNames(toolButton, toolIdle)}
        >
          <ChevronRightIcon className="size-4" />
        </button>
      </div>

      {(onCreate || onPreferences) && (
        <div className="ml-1.5 flex min-w-0 items-center gap-2">
          <span className="font-pixel text-theme truncate text-sm normal-case">
            {onCreate ? 'New Room' : 'Settings'}
          </span>
        </div>
      )}

      {inRoom && room && (
        <div className="ml-1.5 flex min-w-0 items-center gap-2">
          <span
            aria-hidden="true"
            className={classNames(
              'flex size-6 shrink-0 items-center justify-center rounded-md',
              roomTone(room.roomType),
            )}
          >
            <LibraryIcon
              name={room.roomType === 'WATCH' ? 'watch' : 'music'}
              className="size-3.5"
            />
          </span>
          <h1
            title={room.name}
            className="font-pixel text-theme truncate text-sm normal-case"
          >
            {room.name}
          </h1>
          {room.flagged && <ExplicitBadge />}
          <button
            type="button"
            aria-label={
              favourite ? `Unfavourite ${room.name}` : `Favourite ${room.name}`
            }
            title={
              favourite
                ? 'Remove from Favourites (⌘D)'
                : 'Add to Favourites (⌘D)'
            }
            aria-pressed={favourite}
            onClick={() =>
              toggleFavourite({
                id: room.id,
                name: room.name,
                roomType: room.roomType,
              })
            }
            className={classNames(
              toolButton,
              favourite ? toolActive : toolIdle,
            )}
          >
            <LibraryIcon name={favourite ? 'favouriteFilled' : 'favourite'} />
          </button>
          {roomLabels && listenerCount !== null && (
            <button
              type="button"
              aria-label={`${listenerCount} ${listenerCount === 1 ? roomLabels.participant : roomLabels.participants} — show People`}
              aria-pressed={peopleOpen}
              title="People in room (⌥⌘3)"
              onClick={() =>
                window.dispatchEvent(
                  new CustomEvent('zoff-command', {
                    detail: 'inspector-people',
                  }),
                )
              }
              className={classNames(
                'border-theme inline-flex h-6 shrink-0 items-center gap-1.5 rounded-full border px-2 text-caption tabular-nums transition-colors',
                focusRing,
                peopleOpen && 'bg-theme-hover text-theme dark:bg-white/10',
                !peopleOpen &&
                  'bg-theme-surface text-theme-muted hover:bg-theme-hover hover:text-theme',
              )}
            >
              <span
                aria-hidden="true"
                className="bg-secondary size-1.5 shrink-0 rounded-full"
              />
              <span>{listenerCount}</span>
              <span className="hidden sm:inline">
                {listenerCount === 1
                  ? roomLabels.participant
                  : roomLabels.participants}
              </span>
            </button>
          )}
        </div>
      )}

      <div className="ml-auto flex shrink-0 items-center gap-2">
        {onLibrary && (
          <>
            <ToolbarTypeFilter search={search} />
            <Link
              to="/rooms/create"
              aria-label="New Room"
              title="New Room (⌘N)"
              className={classNames(toolButton, toolIdle)}
            >
              <PlusIcon className="size-4" />
            </Link>
            <DesktopSearchField />
          </>
        )}

        {inRoom && room && roomLabels && (
          <>
            <Link
              to={addOpen ? roomPanelHref('') : roomPanelHref('add')}
              replace
              preventScrollReset
              aria-label={addOpen ? 'Close Add to Queue' : roomLabels.add}
              aria-pressed={addOpen}
              title={`${roomLabels.add} (⌘K)`}
              className={classNames(
                'border-theme inline-flex h-7 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors',
                focusRing,
                addOpen && 'bg-theme-hover text-theme dark:bg-white/10',
                !addOpen &&
                  'bg-theme-surface text-theme-muted hover:bg-theme-hover hover:text-theme',
              )}
            >
              <PlusIcon className="size-3.5 shrink-0" />
              <span>{roomLabels.add}</span>
              <kbd className="text-theme-subtle text-2xs ml-0.5 font-mono">
                ⌘K
              </kbd>
            </Link>
            <button
              type="button"
              aria-label="Share Room"
              aria-haspopup="menu"
              title="Share Room"
              onClick={(event) => roomMenu('share', event.currentTarget)}
              className={classNames(
                toolButton,
                shareOpen ? toolButtonActive : toolIdle,
              )}
            >
              <ShareIcon className="size-4" />
            </button>
            <button
              type="button"
              aria-label="More room actions"
              aria-haspopup="menu"
              title="More"
              onClick={(event) => roomMenu('more', event.currentTarget)}
              className={classNames(
                toolButton,
                settingsOpen ? toolButtonActive : toolIdle,
              )}
            >
              <LibraryIcon name="more" />
            </button>
          </>
        )}
      </div>
    </header>
  );
}

interface ToolbarTypeFilterProps {
  search: LibrarySearch;
}

function ToolbarTypeFilter({ search }: ToolbarTypeFilterProps) {
  return (
    <nav
      aria-label="Room type"
      className="border-theme bg-theme-surface flex h-7 items-center gap-0.5 rounded-md border p-0.5"
    >
      {typeFilters.map(([roomType, label]) => {
        const active = search.roomType === roomType;
        return (
          <Link
            key={label}
            to={libraryUrl({ ...search, roomType })}
            replace
            aria-current={active ? 'true' : false}
            className={classNames(
              'flex h-full items-center rounded px-2.5 text-xs font-medium transition-colors',
              focusRing,
              active && 'bg-theme-elevated text-theme shadow-xs',
              !active && 'text-theme-muted hover:text-theme',
            )}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

function DesktopSearchField() {
  const location = useURLLocation();
  const navigate = useNavigate();
  const input = useRef<HTMLInputElement>(null);
  const search = readLibrarySearch(location.href);
  const urlQuery = search.q;
  const [value, setValue] = useState(urlQuery);
  const placeholder =
    search.tab === 'discover' ? 'Search public rooms' : 'Filter rooms';

  useEffect(() => {
    if (document.activeElement !== input.current) setValue(urlQuery);
  }, [urlQuery]);

  const submitQuery = (next: string) => {
    const q = next.trim();
    if (q === urlQuery) return;
    void navigate(libraryUrl({ ...search, q }), { replace: true });
  };

  const clear = () => {
    setValue('');
    if (urlQuery) {
      void navigate(libraryUrl({ ...search, q: '' }), { replace: true });
    }
    input.current?.focus();
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        submitQuery(value);
      }}
      className="border-theme bg-theme-surface text-theme-muted focus-within:ring-secondary flex h-7 w-44 items-center gap-1 rounded-md border pr-1.5 pl-1.5 focus-within:ring-2 lg:w-56"
    >
      <button
        type="submit"
        aria-label={placeholder}
        title="Search (Enter)"
        className="text-theme-muted hover:text-theme inline-flex size-4 shrink-0 items-center justify-center rounded transition-colors"
      >
        <SearchIcon className="size-3.5" />
      </button>
      <input
        ref={input}
        id={desktopSearchId}
        type="search"
        aria-label={placeholder}
        placeholder={placeholder}
        value={value}
        onInput={(event) => {
          const next = event.currentTarget.value;
          setValue(next);
          if (!next.trim() && urlQuery) {
            void navigate(libraryUrl({ ...search, q: '' }), { replace: true });
          }
        }}
        onKeyDown={(event) => {
          if (event.key === 'Escape') clear();
        }}
        className="text-theme placeholder:text-theme-subtle min-w-0 flex-1 bg-transparent text-xs outline-none"
      />
      {value && (
        <button
          type="button"
          aria-label="Clear search"
          onClick={clear}
          className="text-theme-subtle hover:text-theme inline-flex size-4 shrink-0 items-center justify-center rounded"
        >
          <CloseIcon className="size-3" />
        </button>
      )}
    </form>
  );
}
