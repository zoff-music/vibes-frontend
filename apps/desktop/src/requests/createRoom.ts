import {
  api,
  createRoomLifecycleRequests,
  createRoomSuggestionsRequest,
  getHttpError,
  getProviders,
  getRequestErrorMessage,
} from '@vibes/api';
import {
  type CreateRoomRequestV2,
  type RoomType,
  roomNameInputSchema,
} from '@vibes/models';
import { safeParse } from 'valibot';

const rooms = createRoomLifecycleRequests(api);

export async function readSources(signal: AbortSignal) {
  const [, providers] = await getProviders({ signal });
  return providers ?? [];
}

export const suggestRooms = createRoomSuggestionsRequest(api.v3);

export async function reserveName(name: string, signal: AbortSignal) {
  if (name) {
    const parsed = safeParse(roomNameInputSchema, name);
    if (!parsed.success)
      return {
        status: 'error' as const,
        message: parsed.issues[0]?.message ?? 'Enter a valid room name.',
      };
  }
  const [error, reservation] = await rooms.reserveRoom(name, { signal });
  if (error || !reservation) {
    if (error && getHttpError(error)?.response.status === 409)
      return {
        status: 'taken' as const,
        message: 'That room name is already in use. Choose another name.',
      };
    return {
      status: 'error' as const,
      message: await getRequestErrorMessage(
        error,
        'Could not reserve this name.',
      ),
    };
  }
  return { status: 'available' as const, reservation };
}

export async function createRoom(
  input: CreateRoomRequestV2,
  signal: AbortSignal,
) {
  const [error, room] = await rooms.createRoom(input, { signal });
  if (error || !room)
    return {
      error: await getRequestErrorMessage(error, 'Could not create a room.'),
    };
  return { id: room.id };
}

export async function generateRoom(
  prompt: string,
  roomType: RoomType,
  signal: AbortSignal,
) {
  const [error, room] = await rooms.createGeneratedRoom(
    { prompt, roomType },
    { signal },
  );
  if (error || !room)
    return {
      error: await getRequestErrorMessage(
        error,
        'Could not generate your room. Please try again.',
      ),
    };
  return { id: room.id };
}
