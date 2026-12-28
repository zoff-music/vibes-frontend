import { createRoomLifecycleRequests } from '@vibes/api';
import type { RoomUpdateV2, RoomV2 } from '@vibes/models';
import type { MutationArgs, RequestResult } from '@vibes/shared/requests';
import { getRequestErrorMessage, mobileApi } from '@/lib/api';

interface RoomSettingsActionInput {
  update: RoomUpdateV2;
}

export interface RoomSettingsActionData {
  room: RoomV2;
}

const requests = createRoomLifecycleRequests(mobileApi);

export async function updateRoomSettings({
  input,
  params,
  signal,
}: MutationArgs<RoomSettingsActionInput>): Promise<
  RequestResult<RoomSettingsActionData>
> {
  const roomId = params.id;

  if (!roomId || !isRoomSettingsActionInput(input)) {
    return { data: null, error: 'The room settings request was invalid.' };
  }

  const [error, room] = await requests.updateRoom(roomId, input.update, {
    signal,
  });

  if (error || !room) {
    return {
      data: null,
      error: await getRequestErrorMessage(
        error,
        'Could not update room settings.',
      ),
    };
  }

  return { data: { room }, error: '' };
}

function isRoomSettingsActionInput(
  input: unknown,
): input is RoomSettingsActionInput {
  return Boolean(input && typeof input === 'object' && 'update' in input);
}
