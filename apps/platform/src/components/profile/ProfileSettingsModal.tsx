import { useURLLocation } from '@kasperrt/smolter/preact';
import { useEffect } from 'preact/compat';
import { useDesktopUiStore } from '../../stores/desktopUiStore';
import { homeSettingsTab } from '../../utils/homePanel';
import { WebSettings } from '../desktop/WebSettings';

interface ProfileSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ProfileSettingsModal({
  isOpen,
  onClose,
}: ProfileSettingsModalProps) {
  const tab = homeSettingsTab(useURLLocation().pathname) ?? 'general';
  useEffect(() => {
    if (isOpen) {
      useDesktopUiStore.getState().hydrate();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return <WebSettings tab={tab} room={null} onClose={onClose} />;
}
