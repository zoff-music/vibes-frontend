import { createRoomPlaybackRequests, getRequestErrorMessage } from '@vibes/api';
import type { SkipPlaylistItemResponse } from '@vibes/models';
import type { MutationArgs, RequestResult } from '@vibes/shared/requests';
import { tvApi } from '@/lib/api';

const playback = createRoomPlaybackRequests(tvApi);

export async function skipRoomItem({
  input: roomId,
  signal,
}: MutationArgs<string>): Promise<RequestResult<SkipPlaylistItemResponse>> {
  if (!roomId) return { data: null, error: 'Choose a room before skipping.' };
  const [error, data] = await playback.skip(roomId, { signal });
  if (error || !data) {
    return {
      data: null,
      error: await getRequestErrorMessage(error, 'Could not skip. Try again.'),
    };
  }
  return { data, error: '' };
}
