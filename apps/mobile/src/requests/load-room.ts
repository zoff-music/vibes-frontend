import { createRoomPlaybackRequests, createRoomReadRequests } from '@vibes/api';
import type { RoomSnapshot, RoomV2 } from '@vibes/models';
import type { RequestResult } from '@vibes/shared/requests';
import {
  getRemoteRequestErrorMessage,
  getRequestErrorMessage,
  mobileApi,
} from '@/lib/api';
import { normalizeMobileSnapshot } from '@/lib/mobile-content';

interface RoomOptions {
  resolved?: RoomV2;
  controller?: typeof mobileApi;
}

// The resolver and successful sign-in already supply the room. Only a
// refresh or a paired controller needs a separate read for the same data.
export async function loadRoom(
  roomId: string,
  signal: AbortSignal,
  { resolved, controller }: RoomOptions = {},
): Promise<RequestResult<RoomSnapshot>> {
  const client = controller ?? mobileApi;
  const readRequests = createRoomReadRequests(client);
  const playbackRequests = createRoomPlaybackRequests(client);
  const [roomResult, playlistItemsResult, playbackResult] = await Promise.all([
    resolved
      ? ([null, resolved] as const)
      : readRequests.fetchRoom(roomId, { signal }),
    readRequests.fetchPlaylistItems(roomId, { signal }),
    playbackRequests.fetchPlayback(roomId, { signal }),
  ]);
  const error = roomResult[0] ?? playlistItemsResult[0] ?? playbackResult[0];

  if (
    error ||
    !roomResult[1] ||
    !playlistItemsResult[1] ||
    !playbackResult[1]
  ) {
    return {
      data: null,
      error: controller
        ? await getRemoteRequestErrorMessage(
            error,
            'Controlled room is unavailable.',
          )
        : await getRequestErrorMessage(
            error,
            resolved
              ? 'Could not open that room. Check the room name and try again.'
              : 'Could not refresh room.',
          ),
    };
  }

  return {
    data: normalizeMobileSnapshot({
      playback: playbackResult[1],
      room: roomResult[1],
      playlistItems: playlistItemsResult[1],
    }),
    error: '',
  };
}
