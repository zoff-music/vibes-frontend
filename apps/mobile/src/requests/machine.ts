import { createRemoteRequests } from '@vibes/api';
import type {
  RemotePairingV2,
  RemoteStatusV2,
  RemoteUpdateRequestV2,
} from '@vibes/models';
import type { RequestResult } from '@vibes/shared/requests';
import { getRequestErrorMessage, mobileApi } from '@/lib/api';

const requests = createRemoteRequests(mobileApi);

export async function loadMachine(
  signal: AbortSignal,
): Promise<RequestResult<RemoteStatusV2>> {
  const [error, remote] = await requests.fetchOwnedRemote({ signal });

  if (error || !remote) {
    return {
      data: null,
      error: await getRequestErrorMessage(
        error,
        'Could not load remote control status.',
      ),
    };
  }

  return { data: remote, error: '' };
}

export async function enableRemote(
  input: RemoteUpdateRequestV2,
  signal: AbortSignal,
): Promise<RequestResult<RemotePairingV2>> {
  const [error, data] = await requests.createRemote(input, { signal });
  if (error || !data)
    return {
      data: null,
      error: await getRequestErrorMessage(
        error,
        'Could not enable remote control.',
      ),
    };
  return { data, error: '' };
}

export async function disableRemote(remoteId: string, signal: AbortSignal) {
  const [error] = await requests.deleteRemote(remoteId, { signal });
  return error
    ? getRequestErrorMessage(error, 'Could not disable remote control.')
    : '';
}
