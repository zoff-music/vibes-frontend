import { useRequestSignal } from '@vibes/shared/use-request';
import type { SettingsTab } from '@vibes/ui/shared';
import { useCallback, useEffect, useRef } from 'preact/compat';
import { useState } from 'preact/hooks';
import { useDesktopSettingsRoom } from '../hooks/useDesktopSettingsRoom';
import { useWindowLocation } from '../hooks/useWindowLocation';
import { readSettingsRoom } from '../requests/settings';
import { useDesktopUiStore } from '../stores/desktopUiStore';
import type { SettingsRoom } from '../utils/settingsRoom';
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
  const location = useWindowLocation();
  const openSettings = useDesktopUiStore((state) => state.openSettings);
  const closeSettings = useDesktopUiStore((state) => state.closeSettings);
  const [data, setData] = useState<SettingsRoom>();
  const [loading, setLoading] = useState(false);
  const [cancel, start] = useRequestSignal();
  const room = useDesktopSettingsRoom(data?.room);
  const roomId = room?.id;
  const openedAt = useRef(location.pathname);

  useEffect(() => {
    if (openedAt.current !== location.pathname) closeSettings();
  }, [closeSettings, location.pathname]);

  const load = useCallback(async () => {
    if (!roomId) return;
    const signal = start();
    setLoading(true);
    const result = await readSettingsRoom(roomId, signal);
    if (signal.aborted) return;
    setData(result);
    setLoading(false);
  }, [roomId, start]);
  useEffect(() => {
    if (tab !== 'room') return;
    void load();
    return cancel;
  }, [load, cancel, tab]);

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
          loading={loading}
          onRetry={load}
        />
      )}
    </DesktopSettings>
  );
}
