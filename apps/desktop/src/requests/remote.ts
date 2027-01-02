import { api, createRemoteRequests, getRequestErrorMessage } from '@vibes/api';
import { type RemoteResult, remotePlayback } from '@vibes/ui/web';

const remotes = createRemoteRequests(api);

export async function readRemote(signal: AbortSignal) {
  const [, remote] = await remotes.fetchOwnedRemote({ signal });
  return remote;
}

export async function reportRemote(
  remoteId: string,
  roomId: string,
  partyMode: boolean,
  signal: AbortSignal,
) {
  await remotes.updateRemote(remoteId, remotePlayback(roomId, partyMode), {
    signal,
  });
}

export async function enableRemote(
  roomId: string,
  partyMode: boolean,
  signal: AbortSignal,
): Promise<RemoteResult> {
  const [error, pairing] = await remotes.createRemote(
    remotePlayback(roomId, partyMode),
    { signal },
  );
  if (error || !pairing)
    return {
      intent: 'enable',
      error: await getRequestErrorMessage(
        error,
        'Could not enable remote control.',
      ),
    };
  return { intent: 'enable', pairing };
}

export async function disableRemote(
  id: string,
  signal: AbortSignal,
): Promise<RemoteResult> {
  const [error] = await remotes.deleteRemote(id, { signal });
  if (error)
    return {
      intent: 'delete',
      error: await getRequestErrorMessage(
        error,
        'Could not disable remote control.',
      ),
    };
  return { intent: 'delete' };
}
