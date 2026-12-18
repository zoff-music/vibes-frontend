import { useFetcher, useURLLocation } from '@kasperrt/smolter/preact';
import { useRoomStore } from '@vibes/shared';
import type { SettingsRoom } from '@vibes/ui/web';
import { useEffect, useRef } from 'preact/compat';
import { PreferencesRoomSettings } from '../../routes/preferences/components/PreferencesRoomSettings';
import type { PreferencesLoaderData } from '../../routes/preferences/utils/settingsRoom';
import { useDesktopUiStore } from '../../stores/desktopUiStore';
import { usePersistentPlayerStore } from '../../stores/persistentPlayerStore';
import { useRoomLibraryStore } from '../../stores/roomLibraryStore';
import { settingsHref } from '../../utils/desktopSettings';
import { DesktopSettings } from './DesktopSettings';

/**
 * Floating Settings modal hosted by DesktopShell when opened outside a room
 * (for example over Discover, Recent Rooms, or New Room). Closes automatically
 * if the user navigates elsewhere, and loads background room settings on demand.
 */
export function DesktopSettingsOverlay() {
  const location = useURLLocation();
  const settingsModal = useDesktopUiStore((state) => state.settingsModal);
  const openSettings = useDesktopUiStore((state) => state.openSettings);
  const closeSettings = useDesktopUiStore((state) => state.closeSettings);
  const floatingRoom = useDesktopUiStore((state) => state.floatingRoom);
  const activeRoomId = usePersistentPlayerStore((state) => state.activeRoomId);
  const storeRoom = useRoomStore((state) => state.room);
  const libraryRooms = useRoomLibraryStore((state) => state.rooms);
  const roomFetcher = useFetcher<PreferencesLoaderData>();
  const lastPathRef = useRef(location.pathname);

  useEffect(() => {
    if (lastPathRef.current !== location.pathname) {
      lastPathRef.current = location.pathname;
      if (settingsModal) closeSettings();
    }
  }, [closeSettings, location.pathname, settingsModal]);

  const roomId = floatingRoom?.id ?? activeRoomId ?? null;

  useEffect(() => {
    if (
      settingsModal !== 'room' ||
      !roomId ||
      roomFetcher.state !== 'idle' ||
      roomFetcher.data?.room?.id === roomId
    ) {
      return;
    }
    void roomFetcher.load(settingsHref('room', roomId));
  }, [roomFetcher, roomId, settingsModal]);

  if (!settingsModal) return null;

  const loaded =
    roomFetcher.data?.room?.id === roomId ? roomFetcher.data.room : null;
  const known = storeRoom?.id === roomId ? storeRoom : null;
  const saved = libraryRooms.find((entry) => entry.id === roomId);
  const room: SettingsRoom | null = roomId
    ? {
        id: roomId,
        name:
          loaded?.name ??
          known?.name ??
          floatingRoom?.name ??
          saved?.name ??
          roomId,
        roomType:
          loaded?.roomType ?? known?.roomType ?? saved?.roomType ?? 'MUSIC',
      }
    : null;

  return (
    <DesktopSettings
      tab={settingsModal}
      room={room}
      onSelect={(next) => openSettings(next)}
      onClose={closeSettings}
    >
      {loaded && (
        <PreferencesRoomSettings
          room={loaded}
          providers={roomFetcher.data?.providers ?? []}
        />
      )}
      {!loaded && (
        <p role="status" className="text-theme-muted px-1 text-xs">
          Loading {room?.name ?? 'room'}…
        </p>
      )}
    </DesktopSettings>
  );
}
