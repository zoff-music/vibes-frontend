import { classNames, safeWrap, useRoomStore } from '@vibes/shared';
import {
  usePersistentPlayerStore,
  useRoomLibraryStore,
} from '@vibes/shared/room-library';
import { useArtworkPalette } from '@vibes/ui/web';
import { lazy, type ReactNode, Suspense, useEffect } from 'preact/compat';
import { useWindowLocation } from '../hooks/useWindowLocation';
import { useDesktopUiStore } from '../stores/desktopUiStore';
import { useRoomPreviewStore } from '../stores/roomPreviewStore';
import { openDesktopSettings } from '../utils/desktopSettings';
import { readLibrarySearch } from '../utils/librarySearch';
import { currentRoomId, navigate } from '../utils/navigation';
import { DesktopSidebar, librarySections } from './DesktopSidebar';
import {
  DesktopToolbar,
  desktopAddFieldId,
  desktopSearchId,
} from './DesktopToolbar';
import { useWindowsTitleBar, WindowsCaptionButtons } from './WindowsTitleBar';

const DesktopSettingsOverlay = lazy(async () => ({
  default: (await import('./DesktopSettingsOverlay')).DesktopSettingsOverlay,
}));
const RoomPreviewPanel = lazy(async () => ({
  default: (await import('./RoomPreviewPanel')).RoomPreviewPanel,
}));

// Load each panel and subscribe to its data only while it is open.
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
  const location = useWindowLocation();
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
        : (room?.name ?? 'Zoff');

  useEffect(() => {
    document.title = windowTitle;
  }, [windowTitle]);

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
        if (
          currentRoom &&
          currentRoomId(window.location.pathname) === currentRoom.id
        ) {
          useDesktopUiStore.getState().requestQueueSearch();
          const basePath = `/${encodeURIComponent(currentRoom.id)}`;
          if (
            window.location.pathname.endsWith('/chat') ||
            window.location.pathname.endsWith('/people')
          ) {
            navigate(basePath, {
              replace: true,
            });
          }
          return;
        }
        const field = document.getElementById(desktopSearchId);
        if (field instanceof HTMLInputElement) {
          field.focus();
          field.select();
        } else {
          navigate('/library?tab=discover');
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
        openDesktopSettings(targetTab);
      }
      if (detail === 'add') {
        const field = document.getElementById(desktopAddFieldId);
        if (field) {
          field.focus();
        } else if (currentRoom) {
          navigate(`/${encodeURIComponent(currentRoom.id)}/add`);
        }
      }
      if (detail === 'resume') resumeLastRoom();
      if (detail === 'floating-closed') {
        useDesktopUiStore.getState().setFloatingRoom(null);
      }
      // "Back to Zoff" in the floating player reopens its room here.
      if (typeof detail === 'string' && detail.startsWith('room:')) {
        navigate(`/${detail.slice(5)}`);
      }
      if (detail === 'sidebar') toggleSidebar();
      if (detail === 'inspector') toggleInspector();
      if (detail === 'library') navigate('/library');
      if (detail === 'create') navigate('/rooms/create');
      if (detail === 'generate') navigate('/rooms/create?ai=1');
    };

    // Media keys, the Dock and Controls › Resume Last Room: open the room you
    // were in most recently and start it playing.
    let resumeTimer: number | undefined;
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
        navigate('/library?tab=discover');
        return;
      }
      ui.setResumePlayback(true);
      window.clearTimeout(resumeTimer);
      resumeTimer = window.setTimeout(
        () => ui.setResumePlayback(false),
        20_000,
      );
      if (window.location.pathname !== `/${encodeURIComponent(target)}`) {
        navigate(`/${encodeURIComponent(target)}`);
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
      window.clearTimeout(resumeTimer);
      window.removeEventListener('zoff-command', command);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [toggleInspector, toggleSidebar]);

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
