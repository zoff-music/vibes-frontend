import { useNavigate, useURLLocation } from '@kasperrt/smolter/preact';
import { classNames, safeWrap, useRoomStore } from '@vibes/shared';
import { lazy, type ReactNode, Suspense, useEffect } from 'preact/compat';
import { useDesktopUiStore } from '../../stores/desktopUiStore';
import { usePersistentPlayerStore } from '../../stores/persistentPlayerStore';
import { useRoomLibraryStore } from '../../stores/roomLibraryStore';
import { useRoomPreviewStore } from '../../stores/roomPreviewStore';
import {
  isOnCurrentRoomPath,
  settingsTarget,
} from '../../utils/desktopSettings';
import { readLibrarySearch } from '../../utils/librarySearch';
import { keepWindowTitle } from '../../utils/windowTitle';
import { DesktopSidebar, librarySections } from './DesktopSidebar';
import {
  DesktopToolbar,
  desktopAddFieldId,
  desktopSearchId,
} from './DesktopToolbar';
import { useArtworkPalette } from './useArtworkPalette';
import { useWindowsTitleBar, WindowsCaptionButtons } from './WindowsTitleBar';

const DesktopSettingsOverlay = lazy(async () => ({
  default: (await import('./DesktopSettingsOverlay')).DesktopSettingsOverlay,
}));
const RoomPreviewPanel = lazy(async () => ({
  default: (await import('./RoomPreviewPanel')).RoomPreviewPanel,
}));

// Neither panel needs its router subscriptions, fetchers or player/settings
// code while browsing the Library with the panels closed.
function DesktopPanels() {
  const preview = useRoomPreviewStore((state) => Boolean(state.room));
  const settings = useDesktopUiStore((state) => Boolean(state.settingsModal));

  return (
    <>
      {preview && (
        <Suspense fallback={null}>
          <RoomPreviewPanel />
        </Suspense>
      )}
      {settings && (
        <Suspense fallback={null}>
          <DesktopSettingsOverlay />
        </Suspense>
      )}
    </>
  );
}

interface DesktopShellProps {
  children: ReactNode;
}

export function DesktopShell({ children }: DesktopShellProps) {
  useArtworkPalette();
  const titleBar = useWindowsTitleBar();
  const location = useURLLocation();
  const navigate = useNavigate();
  const sidebarOpen = useDesktopUiStore((state) => state.sidebarOpen);
  const hydrated = useDesktopUiStore((state) => state.hydrated);
  const hydrate = useDesktopUiStore((state) => state.hydrate);
  const setSidebarOpen = useDesktopUiStore((state) => state.setSidebarOpen);
  const toggleSidebar = useDesktopUiStore((state) => state.toggleSidebar);
  const toggleInspector = useDesktopUiStore((state) => state.toggleInspector);
  const remember = useRoomLibraryStore((state) => state.remember);
  const room = useRoomStore((state) => state.room);
  const isAdmin = useRoomStore((state) => state.isAdmin);
  const { tab } = readLibrarySearch(location.href);
  // Cinema mode gives the room the whole (fullscreen) window.
  const cinema = new URLSearchParams(location.search).get('view') === 'party';
  const showSidebar = sidebarOpen && !cinema;

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  const windowTitle =
    location.pathname === '/library'
      ? (librarySections.find(([value]) => value === tab)?.[1] ?? 'Zoff')
      : location.pathname === '/rooms/create'
        ? 'New Room · Zoff'
        : location.pathname === '/preferences'
          ? 'Settings'
          : (room?.name ?? 'Zoff');

  useEffect(() => keepWindowTitle(windowTitle), [windowTitle]);

  useEffect(() => {
    if (room?.userId) {
      remember(
        { id: room.id, name: room.name, roomType: room.roomType },
        isAdmin,
      );
    }
  }, [room?.id, room?.name, room?.roomType, room?.userId, isAdmin, remember]);

  useEffect(() => {
    // On desktop the persistent player setting means the floating player
    // window, which is opt-in. Rooms keep playing in the app either way.
    const [, initialized] = safeWrap(() =>
      localStorage.getItem('zoff-desktop-floating-player'),
    );
    if (!initialized) {
      usePersistentPlayerStore.getState().setEnabled(false);
      safeWrap(() => localStorage.setItem('zoff-desktop-floating-player', '1'));
    }

    const command = (event: Event) => {
      const detail: unknown = (event as CustomEvent).detail;
      const currentRoom = useRoomStore.getState().room;

      if (detail === 'back') window.history.back();
      if (detail === 'forward') window.history.forward();
      if (detail === 'search') {
        const addField = document.getElementById(desktopAddFieldId);
        if (addField instanceof HTMLInputElement) {
          addField.focus();
          addField.select();
          return;
        }
        if (isOnCurrentRoomPath(window.location.pathname) && currentRoom) {
          useDesktopUiStore.getState().requestQueueSearch();
          const basePath = `/${encodeURIComponent(currentRoom.id)}`;
          if (
            window.location.pathname.endsWith('/chat') ||
            window.location.pathname.endsWith('/people')
          ) {
            void navigate(basePath, {
              replace: true,
              preventScrollReset: true,
            });
          }
          return;
        }
        const field = document.getElementById(desktopSearchId);
        if (field instanceof HTMLInputElement) {
          field.focus();
          field.select();
        } else {
          void navigate('/library?tab=discover');
        }
      }
      if (detail === 'favourite' && currentRoom) {
        useRoomLibraryStore.getState().toggleFavourite(currentRoom);
      }
      if (
        detail === 'settings' ||
        detail === 'room-settings' ||
        detail === 'about'
      ) {
        const targetTab =
          detail === 'about'
            ? 'about'
            : detail === 'room-settings'
              ? 'room'
              : 'general';
        if (isOnCurrentRoomPath(window.location.pathname)) {
          void navigate(settingsTarget(targetTab), {
            preventScrollReset: true,
          });
        } else {
          const ui = useDesktopUiStore.getState();
          const hasPlaying = Boolean(
            ui.floatingRoom?.id ??
              usePersistentPlayerStore.getState().activeRoomId,
          );
          ui.openSettings(
            targetTab === 'room' && !hasPlaying ? 'general' : targetTab,
          );
        }
      }
      if (detail === 'add') {
        const field = document.getElementById(desktopAddFieldId);
        if (field) {
          field.focus();
        } else if (currentRoom) {
          void navigate(`/${encodeURIComponent(currentRoom.id)}/add`, {
            preventScrollReset: true,
          });
        }
      }
      if (detail === 'resume') resumeLastRoom();
      if (detail === 'floating-closed') {
        useDesktopUiStore.getState().setFloatingRoom(null);
      }
      // "Back to Zoff" in the floating player reopens its room here.
      if (typeof detail === 'string' && detail.startsWith('room:')) {
        void navigate(`/${encodeURIComponent(detail.slice(5))}`);
      }
      if (detail === 'sidebar') toggleSidebar();
      if (detail === 'inspector') toggleInspector();
      if (detail === 'library') void navigate('/library');
      if (detail === 'create') void navigate('/rooms/create');
      if (detail === 'generate') void navigate('/rooms/create?ai=1');
    };

    // Media keys, the Dock and Controls › Resume Last Room: open the room you
    // were in most recently and start it playing.
    const resumeLastRoom = () => {
      const ui = useDesktopUiStore.getState();
      const current = useRoomStore.getState().room;
      const last = useRoomLibraryStore
        .getState()
        .rooms.reduce<{ id: string; visitedAt: number } | null>(
          (latest, entry) =>
            entry.visitedAt > (latest?.visitedAt ?? 0) ? entry : latest,
          null,
        );
      const target = current?.id ?? last?.id;
      if (!target) {
        void navigate('/library?tab=discover');
        return;
      }
      ui.setResumePlayback(true);
      window.setTimeout(() => ui.setResumePlayback(false), 20_000);
      if (window.location.pathname !== `/${encodeURIComponent(target)}`) {
        void navigate(`/${encodeURIComponent(target)}`);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing) return;
      if (
        event.key.toLowerCase() === 'f' &&
        (event.metaKey || event.ctrlKey) &&
        !event.altKey &&
        !event.shiftKey
      ) {
        event.preventDefault();
        window.dispatchEvent(
          new CustomEvent('zoff-command', { detail: 'search' }),
        );
      }
    };
    window.addEventListener('zoff-command', command);
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('zoff-command', command);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [navigate, toggleInspector, toggleSidebar]);

  return (
    <div
      className={classNames(
        'desktop-shell bg-theme text-theme min-h-screen font-body',
        showSidebar && 'desktop-sidebar-visible',
      )}
    >
      {showSidebar && (
        <DesktopSidebar
          unified={Boolean(titleBar)}
          hydrated={hydrated}
          onHide={() => setSidebarOpen(false)}
        />
      )}
      <div className="desktop-content flex min-h-dvh min-w-0 flex-col">
        {!cinema && (
          <DesktopToolbar
            sidebar={sidebarOpen}
            hydrated={hydrated}
            onToggleSidebar={toggleSidebar}
            titleBar={titleBar}
          />
        )}
        <div className="flex min-h-0 flex-1 flex-col">{children}</div>
      </div>
      <DesktopPanels />
      {titleBar && !cinema && <WindowsCaptionButtons bar={titleBar} />}
    </div>
  );
}
