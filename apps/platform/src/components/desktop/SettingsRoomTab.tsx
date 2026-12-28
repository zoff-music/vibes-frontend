import type { SettingsRoom } from '@vibes/ui/web';
import type { PreferencesLoaderData } from '../../routes/preferences/utils/settingsRoom';
import { PreferencesRoomSettings } from './PreferencesRoomSettings';

interface SettingsRoomTabProps {
  data?: PreferencesLoaderData;
  loading: boolean;
  onRetry: () => void;
  room: SettingsRoom;
}

export function SettingsRoomTab({
  data,
  loading,
  onRetry,
  room,
}: SettingsRoomTabProps) {
  if (data?.room?.id === room.id) {
    return (
      <PreferencesRoomSettings
        key={room.id}
        room={data.room}
        providers={data.providers}
      />
    );
  }
  if (loading) {
    return (
      <p role="status" className="text-theme-muted px-1 text-xs">
        Loading {room.name}…
      </p>
    );
  }
  return (
    <div role="alert" className="text-theme-muted space-y-3 px-1 text-xs">
      <p>Could not load settings for {room.name}.</p>
      <button
        type="button"
        className="text-theme focus-visible:ring-secondary rounded underline focus-visible:ring-2"
        onClick={onRetry}
      >
        Try again
      </button>
    </div>
  );
}
