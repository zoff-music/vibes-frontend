import { useRootData, useURLLocation } from '@kasperrt/smolter/preact';
import { useEffect, useRef } from 'preact/compat';
import type { loader as compactLoader } from '../../root/compact/loader';
import { homeSettingsTab } from '../../utils/homePanel';
import { isRemotePath } from '../../utils/platformPaths';
import { WebSettings } from '../settings/WebSettings';

interface ProfileSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ProfileSettingsModal({
  isOpen,
  onClose,
}: ProfileSettingsModalProps) {
  const { pathname } = useURLLocation();
  const tab = homeSettingsTab(pathname) ?? 'general';
  const profile = useRef(useRootData<typeof compactLoader>()?.profile ?? null);
  // A direct Remote settings link includes the profile. A later open should
  // pick up any edits made in the controller's room settings.
  useEffect(() => {
    if (!isOpen) profile.current = null;
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <WebSettings
      tab={tab}
      room={null}
      onClose={onClose}
      {...(isRemotePath(pathname) && { initialProfile: profile.current })}
    />
  );
}
