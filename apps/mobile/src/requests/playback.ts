import {
  createRoomPlaybackRequests,
  createRoomQueueRequests,
} from '@vibes/api';
import type { PlaybackStateV2, SkipPlaylistItemResponse } from '@vibes/models';
import type { RequestResult } from '@vibes/shared/requests';
import { getRequestErrorMessage, mobileApi, type RoomTarget } from '@/lib/api';
import { roomError } from './room-error';

const requests = createRoomPlaybackRequests(mobileApi);
const queue = createRoomQueueRequests(mobileApi);

export async function loadPlayback(
  roomId: string,
  signal: AbortSignal,
): Promise<RequestResult<PlaybackStateV2>> {
  if (!roomId) return { data: null, error: 'A room is required.' };

  const [error, playback] = await requests.fetchPlayback(roomId, { signal });

  if (error || !playback) {
    return {
      data: null,
      error: await getRequestErrorMessage(
        error,
        'Could not reset playback position.',
      ),
    };
  }

  return { data: playback, error: '' };
}

export async function updatePlayback(
  player: RoomTarget,
  action: 'play' | 'pause' | 'seek',
  positionMs: number | undefined,
  signal: AbortSignal,
): Promise<RequestResult<PlaybackStateV2>> {
  const { id, controller } = player;
  const playback = controller
    ? createRoomPlaybackRequests(controller)
    : requests;
  const [error, data] = await playback.updatePlayback(id, action, positionMs, {
    signal,
  });
  if (error || !data)
    return roomError(player.controller, error, 'Could not update playback.');
  return { data, error: '' };
}

export async function skipItem(
  player: RoomTarget,
  signal: AbortSignal,
): Promise<RequestResult<SkipPlaylistItemResponse>> {
  const { id, controller } = player;
  const playback = controller
    ? createRoomPlaybackRequests(controller)
    : requests;
  const [error, data] = await playback.skip(id, { signal });
  if (error || !data)
    return roomError(
      player.controller,
      error,
      'Failed to skip. Please try again.',
    );
  return { data, error: '' };
}

export async function updateQueue(
  player: RoomTarget,
  action: 'vote' | 'remove',
  playlistItemId: string,
  signal: AbortSignal,
): Promise<RequestResult<boolean>> {
  const { id, controller } = player;
  const items = controller ? createRoomQueueRequests(controller) : queue;
  const send = action === 'vote' ? items.vote : items.removePlaylistItem;
  const [error] = await send(id, playlistItemId, { signal });
  if (error)
    return roomError(
      player.controller,
      error,
      action === 'vote'
        ? 'Could not add your vote.'
        : 'Could not remove this item.',
    );
  return { data: true, error: '' };
}
