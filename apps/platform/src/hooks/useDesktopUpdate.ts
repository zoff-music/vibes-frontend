import { useEffect, useState } from 'preact/compat';
import { type DesktopUpdateState, desktopBridge } from '../utils/desktopBridge';

export function useDesktopUpdate() {
  const [state, setState] = useState<DesktopUpdateState | null>(null);
  useEffect(() => {
    const refresh = () => setState(desktopBridge()?.updateState() ?? null);
    refresh();
    window.addEventListener('zoff-update', refresh);
    return () => window.removeEventListener('zoff-update', refresh);
  }, []);
  return state;
}
