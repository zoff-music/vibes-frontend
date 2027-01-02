import { type ApiClient, createRoomReadRequests } from '@vibes/api';
import type { RoomV2 } from '@vibes/models';
import { normalizeMobileRoom } from '@/lib/mobile-content';

interface ControllerTargetRequest {
  client: ApiClient;
  roomId: string;
  signal: AbortSignal;
}

export interface ControllerTarget {
  client: ApiClient;
  room: RoomV2;
  playlistItemCount: number;
}

export async function loadControllerTarget({
  client,
  roomId,
  signal,
}: ControllerTargetRequest): Promise<ControllerTarget | null> {
  if (signal.aborted || !roomId) return null;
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
    client,
    room: normalizeMobileRoom(room),
    playlistItemCount: items.total,
  };
}
