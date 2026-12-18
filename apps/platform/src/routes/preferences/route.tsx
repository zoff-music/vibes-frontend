import {
  useLoaderData,
  useNavigate,
  useURLLocation,
} from '@kasperrt/smolter/preact';
import { useRoomStore } from '@vibes/shared';
import type { SettingsRoom } from '@vibes/ui/web';
import { DesktopSettings } from '../../components/desktop/DesktopSettings';
import { useDesktopUiStore } from '../../stores/desktopUiStore';
import { usePersistentPlayerStore } from '../../stores/persistentPlayerStore';
import { useRoomLibraryStore } from '../../stores/roomLibraryStore';
import { readSettingsTab, settingsHref } from '../../utils/desktopSettings';
import { PreferencesRoomSettings } from './components/PreferencesRoomSettings';
import type { PreferencesLoaderData } from './utils/settingsRoom';

export { clientLoader } from './clientLoader';
export { loader } from './loader';

export default function PreferencesRoute() {
  const data = useLoaderData<PreferencesLoaderData>();
  const location = useURLLocation();
  const navigate = useNavigate();
  const floatingRoom = useDesktopUiStore((state) => state.floatingRoom);
  const activeRoomId = usePersistentPlayerStore((state) => state.activeRoomId);
  const storeRoom = useRoomStore((state) => state.room);
  const libraryRooms = useRoomLibraryStore((state) => state.rooms);

  // The room still playing (mini player or floating window) gets a tab.
  const roomId = floatingRoom?.id ?? activeRoomId ?? data?.room?.id ?? null;
  const loaded = data?.room?.id === roomId ? data.room : null;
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
  const tab = readSettingsTab(location.search, 'general');

  return (
    <main className="min-h-full">
      <DesktopSettings
        tab={tab}
        room={room}
        onClose={() =>
          void navigate('/library', {
            replace: true,
            preventScrollReset: true,
          })
        }
        onSelect={(next) =>
          void navigate(settingsHref(next, room?.id), {
            replace: true,
            preventScrollReset: true,
          })
        }
      >
        {loaded && (
          <PreferencesRoomSettings
            room={loaded}
            providers={data?.providers ?? []}
          />
        )}
        {!loaded && (
          <p role="status" className="text-theme-muted px-1 text-xs">
            Loading {room?.name ?? 'room'}…
          </p>
        )}
      </DesktopSettings>
    </main>
  );
}
