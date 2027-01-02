import { createRoomLifecycleRequests } from '@vibes/api';
import {
  type CreateRoomRequestV2,
  createRoomRequestV2Schema,
  type RoomNameReservation,
  type RoomType,
  roomNameReservationRequestSchema,
} from '@vibes/models';
import type { RequestResult } from '@vibes/shared/requests';
import { safeParse } from 'valibot';
import { getRequestErrorMessage, mobileApi } from '@/lib/api';

const requests = createRoomLifecycleRequests(mobileApi);

export async function reserveRoomName(
  name: string | undefined,
  signal: AbortSignal,
): Promise<RequestResult<RoomNameReservation>> {
  const parsed = safeParse(roomNameReservationRequestSchema, { name });
  if (!parsed.success)
    return {
      data: null,
      error: parsed.issues[0]?.message ?? 'Enter a valid room name.',
    };
  const [error, data] = await requests.reserveRoom(parsed.output.name, {
    signal,
  });
  if (error || !data)
    return {
      data: null,
      error: await getRequestErrorMessage(
        error,
        name
          ? 'Could not reserve this room name.'
          : 'Could not generate a room name.',
      ),
    };
  return { data, error: '' };
}

export async function generateRoom(
  prompt: string,
  roomType: RoomType,
  signal: AbortSignal,
): Promise<RequestResult<string>> {
  const [error, room] = await requests.createGeneratedRoom(
    { prompt, roomType },
    { signal },
  );
  if (error || !room)
    return {
      data: null,
      error: await getRequestErrorMessage(
        error,
        'Could not start playlist generation.',
      ),
    };
  return { data: room.id, error: '' };
}

export async function createRoom(
  input: CreateRoomRequestV2,
  signal: AbortSignal,
): Promise<RequestResult<string>> {
  const parsed = safeParse(createRoomRequestV2Schema, input);
  if (!parsed.success)
    return {
      data: null,
      error: parsed.issues[0]?.message ?? 'Check the room settings.',
    };
  const [error, room] = await requests.createRoom(parsed.output, { signal });
  if (error || !room)
    return {
      data: null,
      error: await getRequestErrorMessage(error, 'Could not create this room.'),
    };
  return { data: room.id, error: '' };
}
