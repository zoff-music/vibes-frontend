import { createRoomQueueRequests } from '@vibes/api';
import type { MutationArgs, RequestResult } from '@vibes/shared/requests';
import { createRemoteApi, getRemoteRequestErrorMessage } from '@/lib/api';

type ControllerQueueInput =
  | { intent: 'remove'; roomId: string; playlistItemId: string }
  | { intent: 'vote'; roomId: string; playlistItemId: string };

export interface ControllerQueueResult {
  intent: 'success';
}

export async function updateControllerQueue({
  input,
  params,
  signal,
}: MutationArgs<ControllerQueueInput>): Promise<
  RequestResult<ControllerQueueResult>
> {
  const remoteId = params.id;
  const controllerToken = params.controllerToken;

  if (!remoteId || !controllerToken || !isControllerQueueInput(input)) {
    return { data: null, error: 'The remote queue request was invalid.' };
  }

  const requests = createRoomQueueRequests(
    createRemoteApi(remoteId, controllerToken),
  );
  const [error] =
    input.intent === 'vote'
      ? await requests.vote(input.roomId, input.playlistItemId, { signal })
      : await requests.removePlaylistItem(input.roomId, input.playlistItemId, {
          signal,
        });

  if (error) {
    return {
      data: null,
      error: await getRemoteRequestErrorMessage(
        error,
        input.intent === 'vote'
          ? 'Could not register vote.'
          : 'Could not remove song.',
      ),
    };
  }

  return { data: { intent: 'success' }, error: '' };
}

function isControllerQueueInput(input: unknown): input is ControllerQueueInput {
  if (!input || typeof input !== 'object' || !('intent' in input)) return false;

  return input.intent === 'remove' || input.intent === 'vote';
}
