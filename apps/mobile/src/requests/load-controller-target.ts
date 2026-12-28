import { createRoomReadRequests } from '@vibes/api';
import type { RoomV2 } from '@vibes/models';
import { createRemoteApi } from '@/lib/api';
import { normalizeMobileRoom } from '@/lib/mobile-content';

interface ControllerTargetRequest {
  controllerToken: string;
  remoteId: string;
  roomId: string;
  signal: AbortSignal;
}

export interface ControllerTarget {
  remoteId: string;
  room: RoomV2;
  playlistItemCount: number;
}

export async function loadControllerTarget({
  controllerToken,
  remoteId,
  roomId,
  signal,
}: ControllerTargetRequest): Promise<ControllerTarget | null> {
  if (signal.aborted || !roomId || !remoteId || !controllerToken) return null;
  const client = createRemoteApi(remoteId, controllerToken);
  // A single item is enough to obtain the full queue total for the generation limit.
  const [roomResult, itemsResult] = await Promise.all([
    createRoomReadRequests(client).fetchRoom(roomId, { signal }),
    client.v3.get(
      '/rooms/{id}/items',
      { id: roomId, $search: { from: 1, to: 1 } },
      { signal },
    ),
  ]);
  const [roomError, room] = roomResult;
  const [itemsError, items] = itemsResult;
  if (
    signal.aborted ||
    roomError ||
    itemsError ||
    !items ||
    room?.id !== roomId
  )
    return null;
  return {
    remoteId,
    room: normalizeMobileRoom(room),
    playlistItemCount: items.total,
  };
}
