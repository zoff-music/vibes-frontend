import { api, executeRoomCommand, readRoomSession } from '@vibes/api';
import type { RoomCommandInput } from '@vibes/models';

export function readRoom(
  roomId: string,
  signal: AbortSignal,
  fullQueue = false,
) {
  return readRoomSession(api, roomId, { signal, fullQueue });
}

export function sendRoomCommand(
  roomId: string,
  input: RoomCommandInput,
  signal: AbortSignal,
) {
  return executeRoomCommand(roomId, input, signal);
}
