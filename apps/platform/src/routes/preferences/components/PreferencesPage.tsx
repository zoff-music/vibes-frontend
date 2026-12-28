import {
  useLoaderData,
  useNavigate,
  useNavigation,
  useRevalidator,
  useURLLocation,
} from '@kasperrt/smolter/preact';
import { DesktopSettings } from '../../../components/desktop/DesktopSettings';
import { SettingsRoomTab } from '../../../components/desktop/SettingsRoomTab';
import { useDesktopSettingsRoom } from '../../../hooks/useDesktopSettingsRoom';
import { readSettingsTab, settingsHref } from '../../../utils/desktopSettings';
import type { PreferencesLoaderData } from '../utils/settingsRoom';

export function PreferencesPage() {
  const data = useLoaderData<PreferencesLoaderData>();
  const location = useURLLocation();
  const navigate = useNavigate();
  const navigation = useNavigation();
  const revalidate = useRevalidator();
  const tab = readSettingsTab(location.search, 'general');
  const requestedRoom =
    tab === 'room' ? new URLSearchParams(location.search).get('room') : null;
  const room = useDesktopSettingsRoom(data?.room, requestedRoom ?? undefined);

  const go = (path: string) => {
    void navigate(path, { replace: true, preventScrollReset: true });
  };
  return (
    <main className="min-h-full">
      <DesktopSettings
        tab={tab}
        room={room}
        onClose={() => go('/library')}
        onSelect={(next) => go(settingsHref(next, room?.id))}
      >
        {room && (
          <SettingsRoomTab
            room={room}
            data={data}
            loading={navigation.state === 'loading'}
            onRetry={() => {
              if (room.id === requestedRoom) void revalidate();
              else go(settingsHref('room', room.id));
            }}
          />
        )}
      </DesktopSettings>
    </main>
  );
}
