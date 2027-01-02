import {
  type ClientActionFunctionArgs,
  readSubmission,
} from '@kasperrt/smolter/preact';
import { executeRoomCommand } from '@vibes/api';
import type { RoomCommandInput, RoomCommandResult } from '@vibes/models';

export async function clientAction({
  request,
  params,
}: ClientActionFunctionArgs): Promise<RoomCommandResult> {
  const roomId = params.id;

  if (!roomId) {
    return {
      error: 'Room ID is required',
      intent: 'joinRoom',
    };
  }

  const body = (await readSubmission(request)) as RoomCommandInput;

  return executeRoomCommand(roomId, body, request.signal);
}
