import { useRouteLoaderData } from '@kasperrt/smolter/preact';
import { useSyncExternalStore } from 'preact/compat';
import { createEmptyRemoteStatus } from '../utils/remoteStatus';
import type { RootLoaderData } from './loader';

let clientRootData: RootLoaderData | undefined;
const listeners = new Set<() => void>();

/**
 * The desktop app serves Platform's client build without a server renderer.
 * Its shell document marks itself so the client boots without hydration.
 */
export function isDesktopShell(): boolean {
  return (
    typeof document !== 'undefined' &&
    document.documentElement.dataset.shell === 'desktop'
  );
}

/**
 * What the desktop shell knows without the network, so its chrome renders
 * at once; the session and remote status follow from the root `clientLoader`.
 */
export function provisionalClientRootData(): RootLoaderData {
  const classes = document.documentElement.classList;
  return {
    desktop: true,
    floating: /ZoffFloating/.test(navigator.userAgent),
    tray: /ZoffTray/.test(navigator.userAgent),
    criticalCss: false,
    castCapable: false,
    debug: false,
    theme: classes.contains('theme-light') ? 'light' : 'auto',
    embedBasePath: '/embed',
    cspNonce: undefined,
    remoteStatus: createEmptyRemoteStatus(),
    sessionProfile: null,
  };
}

export function setClientRootData(data: RootLoaderData) {
  clientRootData = data;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const readClientRootData = () => clientRootData;

/**
 * Root loader data. Server-rendered documents hydrate it; the desktop shell
 * supplies it before mounting, and later root revalidations replace it.
 */
export function useAppRootData(): RootLoaderData | undefined {
  const routed = useRouteLoaderData<RootLoaderData>('root');
  const client = useSyncExternalStore(
    subscribe,
    readClientRootData,
    readClientRootData,
  );
  return routed ?? client;
}
