import { useEffect } from 'preact/compat';
import { useDesktopUiStore } from '../../stores/desktopUiStore';
import { WebSettings } from '../desktop/WebSettings';

interface ProfileSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ProfileSettingsModal({
  isOpen,
  onClose,
}: ProfileSettingsModalProps) {
  useEffect(() => {
    if (isOpen) {
      useDesktopUiStore.getState().hydrate();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return <WebSettings tab="general" room={null} onClose={onClose} />;
}
