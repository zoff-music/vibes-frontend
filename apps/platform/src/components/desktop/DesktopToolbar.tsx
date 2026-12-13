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
import { useRoomLibraryStore } from '../../stores/roomLibraryStore';
import {
  desktopShortcut,
  type WindowsTitleBar,
} from '../../utils/desktopBridge';
import {
  type LibrarySearch,
  libraryUrl,
  readLibrarySearch,
} from '../../utils/librarySearch';
import { librarySections } from './DesktopSidebar';
import {
  focusRing,
  toolActive,
  toolButton,
  toolButtonActive,
  toolIdle,
} from './desktopStyles';
import { LibraryIcon } from './LibraryIcon';
import { RemoteIndicator } from './RemoteIndicator';
import { roomTone } from './roomTone';
import { WindowsAppMenu } from './WindowsTitleBar';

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
  onToggleSidebar: () => void;
  titleBar: WindowsTitleBar | null;
}

export function DesktopToolbar({
  sidebar,
  hydrated,
  onToggleSidebar,
  titleBar,
}: DesktopToolbarProps) {
  const location = useURLLocation();
  const room = useRoomStore((state) => state.room);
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

  const roomPanelHref = (panel: string) => {
    const prefix = preserveInspectorPrefix();
    return `/${encodedRoomId}${prefix}${panel ? `/${panel}` : ''}${location.search}`;
  };

  return (
    <header
      className={classNames(
        'desktop-drag desktop-toolbar border-theme bg-theme sticky top-0 z-30 flex h-13 shrink-0 items-center gap-1.5 border-b',
        titleBar && 'desktop-windows-toolbar pr-37',
        titleBar && sidebar && '-ml-58',
        !titleBar && 'pr-3.5',
        !titleBar && (sidebar ? 'pl-3.5' : 'pl-21'),
      )}
    >
      <div
        className={classNames(
          titleBar
            ? 'flex h-full w-58 shrink-0 items-center gap-1 px-2.5'
            : 'contents',
          titleBar && sidebar && 'bg-theme-surface border-theme border-r',
        )}
      >
        {(!sidebar || titleBar) && (
          <button
            type="button"
            aria-label={sidebar ? 'Hide sidebar' : 'Show sidebar'}
            title={`${sidebar ? 'Hide' : 'Show'} sidebar (${desktopShortcut('⇧⌘L')})`}
            onClick={onToggleSidebar}
            className={classNames(toolButton, toolIdle)}
          >
            <LibraryIcon name="sidebar" />
          </button>
        )}

        {titleBar && <WindowsAppMenu bar={titleBar} />}
        <div
          className={classNames(
            'flex items-center gap-0.5',
            titleBar && 'ml-auto',
          )}
        >
          <button
            type="button"
            aria-label="Back"
            title={`Back (${desktopShortcut('⌘[')})`}
            onClick={() => window.history.back()}
            className={classNames(toolButton, toolIdle)}
          >
            <ChevronLeftIcon className="size-4" />
          </button>
          <button
            type="button"
            aria-label="Forward"
            title={`Forward (${desktopShortcut('⌘]')})`}
            onClick={() => window.history.forward()}
            className={classNames(toolButton, toolIdle)}
          >
            <ChevronRightIcon className="size-4" />
          </button>
        </div>
      </div>

      {titleBar && (
        <div className="ml-3 hidden shrink-0 items-center gap-2 text-sm min-[1120px]:flex">
          <Link
            to="/library"
            title="Library (Ctrl+L)"
            className={classNames(
              'inline-flex h-8 shrink-0 items-center gap-2 rounded-md px-1.5 hover:bg-theme-hover',
              toolIdle,
              focusRing,
            )}
          >
            <LibraryIcon name="library" />
            Library
          </Link>
          {(onLibrary || onCreate || onPreferences || inRoom) && (
            <span aria-hidden="true" className="text-theme-subtle">
              /
            </span>
          )}
          {onLibrary && (
            <span className="text-theme ml-1 truncate">
              {librarySections.find(([tab]) => tab === search.tab)?.[1]}
            </span>
          )}
        </div>
      )}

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
            title={`${favourite ? 'Remove from Favourites' : 'Add to Favourites'} (${desktopShortcut('⌘D')})`}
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
        </div>
      )}

      <div className="ml-auto flex shrink-0 items-center gap-2">
        <RemoteIndicator />
        {onLibrary && (
          <>
            <ToolbarTypeFilter search={search} />
            <Link
              to="/rooms/create"
              aria-label="New Room"
              title={`New Room (${desktopShortcut('⌘N')})`}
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
              title={`${roomLabels.add} (${desktopShortcut('⌘K')})`}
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
                {desktopShortcut('⌘K')}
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
