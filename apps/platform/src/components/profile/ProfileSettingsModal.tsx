import { useEffect, useState } from 'preact/compat';
import { useDesktopUiStore } from '../../stores/desktopUiStore';
import type { SettingsTab } from '../../utils/desktopSettings';
import { DesktopSettings } from '../desktop/DesktopSettings';

interface ProfileSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ProfileSettingsModal({
  isOpen,
  onClose,
}: ProfileSettingsModalProps) {
  const [tab, setTab] = useState<SettingsTab>('general');

  useEffect(() => {
    if (isOpen) {
      useDesktopUiStore.getState().hydrate();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <DesktopSettings
      web
      tab={tab}
      room={null}
      onSelect={setTab}
      onClose={onClose}
    />
  );
}
