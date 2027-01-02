import {
  type ApiClient,
  createRemoteRequests,
  createRoomPlaybackRequests,
  createRoomReadRequests,
} from '@vibes/api';
import type { RemoteUpdateRequestV2 } from '@vibes/models';
import { getEstimatedServerTimeMs } from '@vibes/shared';
import { getRemoteRequestErrorMessage } from '@/lib/api';

interface Controller {
  client: ApiClient;
  remoteId: string;
}

export async function updateController(
  { client, remoteId }: Controller,
  request: RemoteUpdateRequestV2,
  signal: AbortSignal,
) {
  const [error] = await createRemoteRequests(client).updateRemote(
    remoteId,
    request,
    { signal },
  );
  if (!error) return '';
  const fallback =
    request.partyMode !== undefined
      ? 'Could not change party mode.'
      : request.roomId
        ? 'Could not change the controlled room.'
        : 'Could not update remote playback.';
  return getRemoteRequestErrorMessage(error, fallback);
}

export async function resetControllerPosition(
  controller: Controller,
  roomId: string,
  signal: AbortSignal,
) {
  const [error, playback] = await createRoomPlaybackRequests(
    controller.client,
  ).fetchPlayback(roomId, { signal });
  if (signal.aborted) return '';
  if (error || !playback)
    return getRemoteRequestErrorMessage(
      error,
      'Could not get the room playback position.',
    );
  const elapsed = playback.isPlaying
    ? Math.max(0, getEstimatedServerTimeMs() - playback.serverTimeMs)
    : 0;
  const duration = (playback.currentPlaylistItem?.duration ?? 0) * 1_000;
  return updateController(
    controller,
    {
      currentPlaylistItemId: playback.currentPlaylistItem?.id ?? '',
      playbackIsPlaying: playback.isPlaying,
      playbackPositionMs: Math.min(
        playback.positionMs + elapsed,
        duration || Number.MAX_VALUE,
      ),
    },
    signal,
  );
}

export async function changeControllerRoom(
  controller: Controller,
  name: string,
  signal: AbortSignal,
) {
  const [error, room] = await createRoomReadRequests(
    controller.client,
  ).resolveRoom(name, { signal });
  if (signal.aborted) return '';
  if (error || !room)
    return getRemoteRequestErrorMessage(error, 'Could not find that room.');
  return updateController(controller, { roomId: room.id }, signal);
}
