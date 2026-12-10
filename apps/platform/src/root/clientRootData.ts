import { useRouteLoaderData } from '@kasperrt/smolter/preact';
import { api } from '@vibes/api';
import type { RemoteStatusV2, SessionProfile } from '@vibes/models';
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

/** Root data for a client-only document, built from the browser session. */
export async function loadClientRootData(
  signal?: AbortSignal,
): Promise<RootLoaderData> {
  // Optional session UI must not hold the first paint through retry backoff.
  const options = { retry: 0, ...(signal && { signal }) };
  const [[profileError, profile], [remoteError, remote]] = await Promise.all([
    api.get('/sessions', null, options),
    api.v2.get('/remotes', null, options),
  ]);
  const sessionProfile: SessionProfile | null = profileError
    ? null
    : (profile ?? null);
  const remoteStatus: RemoteStatusV2 =
    remoteError || !remote ? createEmptyRemoteStatus() : remote;

  return { ...provisionalClientRootData(), remoteStatus, sessionProfile };
}

/**
 * What the desktop shell knows without the network, so its chrome renders
 * at once; the session and remote status follow from `loadClientRootData`.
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
