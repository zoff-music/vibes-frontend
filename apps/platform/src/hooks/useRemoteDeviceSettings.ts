import { useNavigate, useURLLocation } from '@kasperrt/smolter/preact';
import { isRemoteDeviceSettings } from '../utils/platformPaths';

export function useRemoteDeviceSettings() {
  const location = useURLLocation();
  const navigate = useNavigate();
  const url = new URL(
    typeof window === 'undefined' ? location.href : window.location.href,
  );
  const isOpen = isRemoteDeviceSettings(url.pathname);
  const base = url.pathname
    .replace(/\/settings\/device\/?$/, '')
    .replace(/\/$/, '');
  const suffix = `${url.search}${url.hash}`;
  const settingsHref = `${base}/settings/device${suffix}`;
  const close = () => {
    void navigate(`${base}${suffix}`, {
      replace: true,
      preventScrollReset: true,
    });
  };

  return { isOpen, settingsHref, close };
}
