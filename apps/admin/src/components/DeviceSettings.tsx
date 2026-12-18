import { useDeviceDefaultsRestore, WebSettingsDialog } from '@vibes/ui/web';

interface DeviceSettingsProps {
  onClose: () => void;
}

export function DeviceSettings({ onClose }: DeviceSettingsProps) {
  const defaults = useDeviceDefaultsRestore();

  return (
    <WebSettingsDialog
      defaults={defaults}
      onClose={onClose}
      profilePath="/admin/resources/profile"
    />
  );
}
