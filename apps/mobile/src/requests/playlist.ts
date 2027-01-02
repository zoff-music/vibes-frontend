import { createQueueAddRequests, createRoomQueueRequests } from '@vibes/api';
import type {
  AddPlaylistItemRequest,
  AddPlaylistRequestV2,
} from '@vibes/models';
import { mobileApi, type RoomTarget } from '@/lib/api';
import { roomError } from './room-error';

export async function generatePlaylist(
  target: RoomTarget,
  prompt: string,
  signal: AbortSignal,
) {
  const requests = createRoomQueueRequests(target.controller ?? mobileApi);
  const [error] = await requests.generatePlaylist(
    target.id,
    { prompt },
    { signal },
  );
  if (error)
    return roomError(
      target.controller,
      error,
      'Could not start playlist generation.',
    );
  return { data: true, error: '' };
}

export async function addPlaylistItem(
  target: RoomTarget,
  item: AddPlaylistItemRequest,
  signal: AbortSignal,
) {
  const requests = createQueueAddRequests(target.controller ?? mobileApi);
  const [error] = await requests.addPlaylistItem(target.id, item, { signal });
  if (error)
    return roomError(target.controller, error, 'Could not add this item.');
  return { data: true, error: '' };
}

export async function queuePlaylist(
  target: RoomTarget,
  request: AddPlaylistRequestV2,
  signal: AbortSignal,
) {
  const requests = createQueueAddRequests(target.controller ?? mobileApi);
  const [error, playlist] = await requests.addPlaylist(target.id, request, {
    signal,
  });
  if (error || !playlist)
    return roomError(
      target.controller,
      error,
      'Could not queue this playlist.',
    );
  return { data: playlist.queuedCount, error: '' };
}
