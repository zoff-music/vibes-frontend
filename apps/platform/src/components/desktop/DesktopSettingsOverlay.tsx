import { useFetcher, useURLLocation } from '@kasperrt/smolter/preact';
import type { SettingsTab } from '@vibes/ui/shared';
import { useEffect, useRef } from 'preact/compat';
import { useDesktopSettingsRoom } from '../../hooks/useDesktopSettingsRoom';
import type { PreferencesLoaderData } from '../../routes/preferences/utils/settingsRoom';
import { useDesktopUiStore } from '../../stores/desktopUiStore';
import { settingsHref } from '../../utils/desktopSettings';
import { DesktopSettings } from './DesktopSettings';
import { SettingsRoomTab } from './SettingsRoomTab';

/** Subscribe to playing-room state only while Settings is open over the workspace. */
export function DesktopSettingsOverlay() {
  const tab = useDesktopUiStore((state) => state.settingsModal);
  if (!tab) return null;
  return <OpenSettingsOverlay tab={tab} />;
}

interface OpenSettingsOverlayProps {
  tab: SettingsTab;
}

function OpenSettingsOverlay({ tab }: OpenSettingsOverlayProps) {
  const location = useURLLocation();
  const openSettings = useDesktopUiStore((state) => state.openSettings);
  const closeSettings = useDesktopUiStore((state) => state.closeSettings);
  const { data, load, state } = useFetcher<PreferencesLoaderData>();
  const room = useDesktopSettingsRoom(data?.room);
  const roomId = room?.id;
  const openedAt = useRef(location.pathname);
  const requested = useRef<string | null>(null);

  useEffect(() => {
    if (openedAt.current !== location.pathname) closeSettings();
  }, [closeSettings, location.pathname]);

  useEffect(() => {
    if (tab !== 'room' || !roomId || requested.current === roomId) return;
    requested.current = roomId;
    void load(settingsHref('room', roomId));
  }, [load, roomId, tab]);

  return (
    <DesktopSettings
      tab={tab}
      room={room}
      onSelect={openSettings}
      onClose={closeSettings}
    >
      {room && (
        <SettingsRoomTab
          room={room}
          {...(data && { data })}
          loading={state !== 'idle' || requested.current !== room.id}
          onRetry={() => void load(settingsHref('room', room.id))}
        />
      )}
    </DesktopSettings>
  );
}
