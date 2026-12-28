import { createQueueAddRequests, createRoomQueueRequests } from '@vibes/api';
import type {
  AddPlaylistItemRequest,
  AddPlaylistRequestV2,
} from '@vibes/models';
import type { MutationArgs, RequestResult } from '@vibes/shared/requests';
import { createRemoteApi, getRequestErrorMessage, mobileApi } from '@/lib/api';

interface RemoteCredentials {
  controllerToken: string;
  remoteId: string;
}

type SearchInput =
  | {
      credentials?: RemoteCredentials;
      intent: 'addPlaylist';
      request: AddPlaylistRequestV2;
    }
  | {
      credentials?: RemoteCredentials;
      intent: 'addPlaylistItem';
      request: AddPlaylistItemRequest;
    }
  | {
      credentials?: RemoteCredentials;
      intent: 'generate';
      prompt: string;
    };

export interface SearchResult {
  intent: 'playlistQueued' | 'success';
  queuedCount?: number;
}

export async function updateSearch({
  input,
  params,
  signal,
}: MutationArgs<SearchInput>): Promise<RequestResult<SearchResult>> {
  const roomId = params.id;

  if (!roomId) return { data: null, error: 'A room is required.' };

  if (!isSearchInput(input)) {
    return { data: null, error: 'The playlist request was invalid.' };
  }

  const client = input.credentials
    ? createRemoteApi(
        input.credentials.remoteId,
        input.credentials.controllerToken,
      )
    : mobileApi;

  if (input.intent === 'generate') {
    const [error] = await createRoomQueueRequests(client).generatePlaylist(
      roomId,
      { prompt: input.prompt },
      { signal },
    );

    if (error) return failure(error, 'Could not start playlist generation.');

    return { data: { intent: 'success' }, error: '' };
  }

  const requests = createQueueAddRequests(client);

  if (input.intent === 'addPlaylistItem') {
    const [error] = await requests.addPlaylistItem(roomId, input.request, {
      signal,
    });

    if (error) return failure(error, 'Could not add this item.');

    return { data: { intent: 'success' }, error: '' };
  }

  const [error, playlistImport] = await requests.addPlaylist(
    roomId,
    input.request,
    { signal },
  );

  if (error) return failure(error, 'Could not queue this playlist.');

  if (!playlistImport) {
    return { data: null, error: 'Could not queue this playlist.' };
  }

  return {
    data: {
      intent: 'playlistQueued',
      queuedCount: playlistImport.queuedCount,
    },
    error: '',
  };
}

async function failure(
  error: Error,
  fallback: string,
): Promise<RequestResult<SearchResult>> {
  return { data: null, error: await getRequestErrorMessage(error, fallback) };
}

function isSearchInput(input: unknown): input is SearchInput {
  if (!input || typeof input !== 'object' || !('intent' in input)) return false;

  return ['addPlaylist', 'addPlaylistItem', 'generate'].includes(
    String(input.intent),
  );
}
