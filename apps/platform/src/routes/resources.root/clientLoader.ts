import type { ClientLoaderArgs } from '@kasperrt/smolter/preact';
import { api } from '@vibes/api';
import type { RemoteStatusV2, SessionProfile } from '@vibes/models';
import {
  isDesktopShell,
  provisionalClientRootData,
} from '../../root/clientRootData';
import type { loader, RootLoaderData } from '../../root/loader';
import { createEmptyRemoteStatus } from '../../utils/remoteStatus';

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

// Server-rendered documents revalidate through the server loader; the desktop
// shell has no server renderer and rebuilds root data in the browser.
export async function clientLoader({
  request,
  serverLoader,
}: ClientLoaderArgs<typeof loader>) {
  if (!isDesktopShell()) return serverLoader();
  return loadClientRootData(request.signal);
}
