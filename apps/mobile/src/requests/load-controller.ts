import { type ApiClient, createRemoteRequests, getHttpError } from '@vibes/api';
import type { RemoteStatusV2, RoomSnapshot } from '@vibes/models';
import type { RequestResult } from '@vibes/shared/requests';
import { getRemoteRequestErrorMessage } from '@/lib/api';
import { loadRoom } from './load-room';

export interface ControllerRemoteData {
  remote: RemoteStatusV2;
  snapshot: RoomSnapshot | null;
}

export async function loadController(
  client: ApiClient,
  remoteId: string,
  signal: AbortSignal,
): Promise<RequestResult<ControllerRemoteData>> {
  const [remoteError, remote] = await createRemoteRequests(client).fetchRemote(
    remoteId,
    { signal },
  );

  if (signal.aborted) return { data: null, error: '' };
  if (remoteError || !remote) {
    const status = remoteError
      ? getHttpError(remoteError)?.response.status
      : null;

    return {
      data: null,
      error: invalidRemoteStatuses.includes(status ?? 0)
        ? 'REMOTE_CREDENTIALS_INVALID'
        : await getRemoteRequestErrorMessage(
            remoteError,
            'Remote is unavailable.',
          ),
    };
  }

  if (!remote.currentRoomId) {
    return {
      data: { remote, snapshot: null },
      error: '',
    };
  }

  const { data: snapshot, error } = await loadRoom(
    remote.currentRoomId,
    signal,
    { controller: client },
  );
  if (!snapshot) return { data: null, error };

  return {
    data: { remote, snapshot },
    error: '',
  };
}

const invalidRemoteStatuses = [401, 403, 404, 410];
