import { Link, useNavigate, useURLLocation } from '@kasperrt/smolter/preact';
import { classNames, usePlaybackStore, useRoomStore } from '@vibes/shared';
import { PUBLIC_ROOM_PAGE_SIZE } from '@vibes/shared/constants';
import { useThemeStore } from '@vibes/shared/themeStore';
import type { SettingsTab } from '@vibes/ui/shared';
import {
  LibraryIcon,
  type LibraryIconName,
  PlusIcon,
  roomToneText,
  SettingsIcon,
  SiteBrand,
} from '@vibes/ui/web';
import { useMemo, useState } from 'preact/compat';
import { useDesktopUiStore } from '../../stores/desktopUiStore';
import { usePersistentPlayerStore } from '../../stores/persistentPlayerStore';
import { useRoomLibraryStore } from '../../stores/roomLibraryStore';
import {
  desktopShortcut,
  popupMenu,
  separator,
} from '../../utils/desktopBridge';
import {
  isOnCurrentRoomPath,
  settingsTarget,
} from '../../utils/desktopSettings';
import { type LibraryTab, readLibrarySearch } from '../../utils/librarySearch';
import { DesktopUpdateNotice } from './DesktopUpdateSettings';
import {
  focusRing,
  sectionLabel,
  sidebarRow,
  sidebarRowSelected,
  toolButton,
  toolIdle,
} from './desktopStyles';

export const librarySections: readonly [LibraryTab, string, LibraryIconName][] =
  [
    ['discover', 'Discover', 'discover'],
    ['recent', 'Recent Rooms', 'recent'],
    ['favourites', 'Favourite Rooms', 'favourite'],
    ['mine', 'My Rooms', 'mine'],
  ];

interface DesktopSidebarProps {
  unified: boolean;
  hydrated: boolean;
  onHide: () => void;
}

export function DesktopSidebar({
  unified,
  hydrated,
  onHide,
}: DesktopSidebarProps) {
  const location = useURLLocation();
  const rooms = useRoomLibraryStore((state) => state.rooms);
  const room = useRoomStore((state) => state.room);
  const activeRoomId = usePersistentPlayerStore((state) => state.activeRoomId);
  const currentTrackTitle = usePlaybackStore(
    (state) => state.currentPlaylistItem?.title,
  );
  const isPlaying = usePlaybackStore((state) => state.isPlaying);
  const onLibrary = location.pathname === '/library';
  const onCreate = location.pathname === '/rooms/create';
  const onNonRoomPage =
    onLibrary || onCreate || location.pathname === '/preferences';
  const floatingRoom = useDesktopUiStore((state) => state.floatingRoom);
  const settingsModal = useDesktopUiStore((state) => state.settingsModal);
  const { tab } = readLibrarySearch(location.href);

  const counts = useMemo(() => {
    if (!hydrated) return { recent: 0, favourites: 0, mine: 0 };

    let recent = 0;
    let favourites = 0;
    let mine = 0;
    for (const entry of rooms) {
      if (entry.visitedAt > 0) recent += 1;
      if (entry.favourite) favourites += 1;
      if (entry.admin) mine += 1;
    }

    return { recent, favourites, mine };
  }, [hydrated, rooms]);

  const favourites = useMemo(
    () => (hydrated ? rooms.filter((entry) => entry.favourite) : []),
    [hydrated, rooms],
  );

  const [page, setPage] = useState(0);
  const pages = Math.ceil(favourites.length / PUBLIC_ROOM_PAGE_SIZE);
  const current = Math.min(page, Math.max(0, pages - 1));
  const from = current * PUBLIC_ROOM_PAGE_SIZE;
  const shortcuts = favourites.slice(from, from + PUBLIC_ROOM_PAGE_SIZE);

  const viewedRoomId = onNonRoomPage ? null : room?.id;
  // The room playing while you browse: in the in-app mini player, or popped
  // out into the floating player window.
  const returnRoom = onNonRoomPage
    ? (floatingRoom ?? (activeRoomId && room ? room : null))
    : null;

  return (
    <aside
      className={classNames(
        'desktop-sidebar border-theme bg-theme-surface fixed bottom-0 left-0 z-40 flex w-58 flex-col border-r',
        unified ? 'top-13 pt-4' : 'top-0',
      )}
    >
      {!unified && (
        <>
          <div className="desktop-drag flex h-13 shrink-0 items-center justify-end pr-2.5 pl-20">
            <button
              type="button"
              aria-label="Hide sidebar"
              title="Hide sidebar (⇧⌘L)"
              onClick={onHide}
              className={classNames(toolButton, toolIdle)}
            >
              <LibraryIcon name="sidebar" />
            </button>
          </div>

          <div className="px-3 pb-3">
            <Link
              to="/library"
              aria-label="Zoff library"
              className={classNames(
                'desktop-brand flex w-fit items-center gap-2 rounded-md px-1.5 py-1',
                focusRing,
              )}
            >
              <SiteBrand />
            </Link>
          </div>
        </>
      )}
      <nav
        aria-label="Library"
        className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-2.5 pb-3"
      >
        <div>
          <p className={sectionLabel}>Library</p>
          <ul className="space-y-0.5">
            {librarySections.map(([value, label, icon]) => {
              const selected = onLibrary && tab === value;
              const badgeCount =
                value === 'recent'
                  ? counts.recent
                  : value === 'favourites'
                    ? counts.favourites
                    : value === 'mine'
                      ? counts.mine
                      : 0;

              return (
                <li key={value}>
                  <Link
                    to={`/library?tab=${value}`}
                    prefetchData={!selected}
                    aria-current={selected ? 'page' : false}
                    className={classNames(
                      sidebarRow,
                      selected && sidebarRowSelected,
                      !selected && 'text-theme',
                    )}
                  >
                    <LibraryIcon
                      name={icon}
                      className={classNames(
                        selected && 'text-pink-700 dark:text-primary-light',
                        !selected && 'text-theme-muted',
                      )}
                    />
                    <span className="min-w-0 flex-1 truncate">{label}</span>
                    {badgeCount > 0 && (
                      <span className="text-theme-subtle text-caption tabular-nums">
                        {badgeCount}
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>

        <div>
          <p className={sectionLabel}>Create</p>
          <ul className="space-y-0.5">
            <li>
              <Link
                to="/rooms/create"
                aria-current={onCreate ? 'page' : false}
                className={classNames(
                  sidebarRow,
                  onCreate && sidebarRowSelected,
                  !onCreate && 'text-theme',
                )}
              >
                <PlusIcon className="text-theme-muted size-4 shrink-0" />
                <span className="min-w-0 flex-1 truncate">New Room</span>
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <p className={sectionLabel}>Favourites</p>
          <ul className="space-y-0.5">
            {shortcuts.map((entry) => {
              const isCurrent = viewedRoomId === entry.id;
              const isLive = activeRoomId === entry.id;

              return (
                <li key={entry.id}>
                  <Link
                    to={`/${encodeURIComponent(entry.id)}`}
                    aria-current={isCurrent ? 'page' : false}
                    className={classNames(
                      sidebarRow,
                      isCurrent && sidebarRowSelected,
                    )}
                  >
                    <LibraryIcon
                      name={entry.roomType === 'WATCH' ? 'watch' : 'music'}
                      className={roomToneText(entry.roomType)}
                    />
                    <span className="font-pixel min-w-0 flex-1 truncate text-xs">
                      {entry.name}
                    </span>
                    {isLive && (
                      <>
                        <span
                          aria-hidden="true"
                          title={isPlaying ? 'Playing' : 'Active room'}
                          className={classNames(
                            'size-2 shrink-0 rounded-full',
                            isPlaying ? 'bg-secondary' : 'bg-theme-subtle',
                          )}
                        />
                        <span className="sr-only">
                          {isPlaying ? 'Playing' : 'Active room'}
                        </span>
                      </>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
          {pages > 1 && (
            <div className="text-theme-muted mt-1 flex items-center justify-between px-2 text-xs tabular-nums">
              <button
                type="button"
                aria-label="Previous favourites"
                className={classNames(toolButton, toolIdle)}
                disabled={current === 0}
                onClick={() => setPage(current - 1)}
              >
                ←
              </button>
              <span aria-live="polite">
                {current + 1} / {pages}
              </span>
              <button
                type="button"
                aria-label="Next favourites"
                className={classNames(toolButton, toolIdle)}
                disabled={current + 1 >= pages}
                onClick={() => setPage(current + 1)}
              >
                →
              </button>
            </div>
          )}
          {!favourites.length && (
            <p className="text-theme-subtle px-2.5 text-xs leading-5">
              Favourite rooms appear here.
            </p>
          )}
        </div>
      </nav>

      {returnRoom && (
        <div className="border-theme shrink-0 border-t px-2.5 py-2">
          <Link
            to={`/${encodeURIComponent(returnRoom.id)}`}
            className={classNames(
              'border-theme bg-theme-elevated hover:bg-theme-hover flex items-center gap-2.5 rounded-lg border px-2.5 py-2 transition-colors',
              focusRing,
            )}
          >
            <span
              aria-hidden="true"
              className={classNames(
                'size-2 shrink-0 rounded-full',
                isPlaying || floatingRoom ? 'bg-secondary' : 'bg-theme-subtle',
              )}
            />
            <span className="min-w-0 flex-1">
              <span className="font-pixel text-theme block truncate text-xs">
                {returnRoom.name}
              </span>
              <span className="text-theme-muted text-caption block truncate">
                {floatingRoom
                  ? 'Playing in the floating player'
                  : (currentTrackTitle ?? 'Return to room')}
              </span>
            </span>
          </Link>
        </div>
      )}

      <div className="border-theme shrink-0 border-t p-2.5">
        <DesktopUpdateNotice />
        <SettingsButton
          roomName={
            onNonRoomPage ? (returnRoom?.name ?? null) : (room?.name ?? null)
          }
          selected={
            settingsModal !== null ||
            location.pathname === '/preferences' ||
            (!onNonRoomPage && location.pathname.endsWith('/settings'))
          }
        />
      </div>
    </aside>
  );
}

interface SettingsButtonProps {
  /** The room you're in or listening to; Settings includes a section for it. */
  roomName: string | null;
  selected: boolean;
}

/**
 * The one Settings entry point, bottom left. Left-click opens the floating
 * Settings modal directly; right-click opens a native quick-action menu.
 */
function SettingsButton({ roomName, selected }: SettingsButtonProps) {
  const navigate = useNavigate();
  const openSettings = useDesktopUiStore((state) => state.openSettings);
  const themeId = useThemeStore((state) => state.themeId);
  const setTheme = useThemeStore((state) => state.setTheme);

  const openModal = (tab: SettingsTab) => {
    if (isOnCurrentRoomPath(window.location.pathname)) {
      void navigate(settingsTarget(tab), { preventScrollReset: true });
      return;
    }
    openSettings(tab === 'room' && !roomName ? 'general' : tab);
  };

  const openQuickMenu = async (anchor: HTMLElement) => {
    const rect = anchor.getBoundingClientRect();
    const chosen = await popupMenu(
      [
        { id: 'settings', label: 'Settings…', accelerator: 'CmdOrCtrl+,' },
        ...(roomName
          ? [
              {
                id: 'room',
                label: `Settings for ${roomName}…`,
                accelerator: 'Shift+CmdOrCtrl+,',
              },
            ]
          : []),
        separator,
        {
          label: 'Appearance',
          submenu: [
            {
              id: 'theme:auto',
              label: 'Auto',
              type: 'radio',
              checked: themeId === 'auto',
            },
            {
              id: 'theme:light',
              label: 'Light',
              type: 'radio',
              checked: themeId === 'light',
            },
            {
              id: 'theme:dark',
              label: 'Dark',
              type: 'radio',
              checked: themeId === 'dark',
            },
          ],
        },
        separator,
        { id: 'help', label: 'Zoff Help' },
      ],
      { x: rect.left, y: rect.top - 6 },
    );
    if (chosen === 'settings' || chosen === 'room') {
      openModal(chosen === 'room' ? 'room' : 'general');
    }
    if (chosen === 'theme:auto') setTheme('auto');
    if (chosen === 'theme:light') setTheme('light');
    if (chosen === 'theme:dark') setTheme('dark');
    if (chosen === 'help') window.open('https://zoff.me/faq', '_blank');
  };

  return (
    <button
      type="button"
      title={`Settings (${desktopShortcut('⌘,')})`}
      onClick={() => openModal('general')}
      onContextMenu={(event) => {
        event.preventDefault();
        void openQuickMenu(event.currentTarget);
      }}
      className={classNames(sidebarRow, selected && sidebarRowSelected)}
    >
      <SettingsIcon className="text-theme-muted size-4 shrink-0" />
      Settings
    </button>
  );
}
