import type { SessionProfile } from '@vibes/models';
import type { SettingsSearchItem } from '@vibes/ui/shared';
import {
  type SettingsRoom,
  useDeviceDefaultsRestore,
  WebSettingsDialog,
} from '@vibes/ui/web';
import type { ComponentChildren } from 'preact';

interface RemoteDeviceSettingsProps {
  onClose: () => void;
  initialProfile?: SessionProfile | null;
  room?: SettingsRoom;
  searchItems?: readonly SettingsSearchItem[];
  children?: ComponentChildren;
}

export function RemoteDeviceSettings({
  onClose,
  initialProfile = null,
  room,
  searchItems,
  children,
}: RemoteDeviceSettingsProps) {
  const defaults = useDeviceDefaultsRestore();

  return (
    <WebSettingsDialog
      defaults={defaults}
      onClose={onClose}
      initialProfile={initialProfile}
      profilePath="/resources/profile"
      {...(room && { room, tab: 'room' })}
      {...(searchItems && { searchItems })}
    >
      {children}
    </WebSettingsDialog>
  );
}
