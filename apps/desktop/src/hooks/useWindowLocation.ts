import { useMemo, useSyncExternalStore } from 'preact/compat';
import { listenForNavigation, windowPath } from '../utils/navigation';

const currentUrl = () => window.location.href;

export function useWindowLocation() {
  const href = useSyncExternalStore(
    listenForNavigation,
    currentUrl,
    currentUrl,
  );
  return useMemo(() => {
    const url = new URL(href);
    url.pathname = windowPath(url.pathname);
    return url;
  }, [href]);
}
