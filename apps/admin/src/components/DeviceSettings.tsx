import { useRootData } from '@kasperrt/smolter/preact';
import { useDeviceDefaultsRestore, WebSettingsDialog } from '@vibes/ui/web';
import type { RootLoaderData } from '../root/loader';

interface DeviceSettingsProps {
  onClose: () => void;
}

export function DeviceSettings({ onClose }: DeviceSettingsProps) {
  const defaults = useDeviceDefaultsRestore();
  const rootData = useRootData<RootLoaderData>();

  return (
    <WebSettingsDialog
      defaults={defaults}
      onClose={onClose}
      profilePath="/admin/resources/profiles"
      initialProfile={rootData.sessionProfile}
    />
  );
}
