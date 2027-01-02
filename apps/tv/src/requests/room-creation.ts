import {
  createProvidersRequest,
  createRoomLifecycleRequests,
  getRequestErrorMessage,
} from '@vibes/api';
import type { RoomType } from '@vibes/models';
import { DEFAULT_ROOM_SETTINGS } from '@vibes/shared';
import type { RequestResult } from '@vibes/shared/requests';
import { tvApi } from '@/lib/api';

const requests = createRoomLifecycleRequests(tvApi);
const getProviders = createProvidersRequest(tvApi);

export async function generateRoom(
  prompt: string,
  roomType: RoomType,
  signal: AbortSignal,
): Promise<RequestResult<string>> {
  const normalizedPrompt = prompt.trim();

  if (!normalizedPrompt) {
    return { data: null, error: 'Describe the playlist you want.' };
  }

  const [error, room] = await requests.createGeneratedRoom(
    { prompt: normalizedPrompt, roomType },
    { signal },
  );

  if (error || !room) {
    return {
      data: null,
      error: await getRequestErrorMessage(
        error,
        'Could not start playlist generation.',
      ),
    };
  }

  return { data: room.id, error: '' };
}

export async function createRoom(
  name: string,
  roomType: RoomType,
  signal: AbortSignal,
): Promise<RequestResult<string>> {
  const displayName = name.trim();
  if (!displayName) return { data: null, error: 'Enter a room name.' };
  const [providerError, providers] = await getProviders({ signal });
  if (signal.aborted) return { data: null, error: '' };
  if (providerError || !providers?.length) {
    return {
      data: null,
      error: await getRequestErrorMessage(
        providerError,
        'Music providers are not available right now.',
      ),
    };
  }
  const enabledSources = providers.filter(
    (provider) => roomType !== 'WATCH' || provider === 'youtube',
  );

  if (enabledSources.length === 0) {
    return { data: null, error: 'YouTube is unavailable right now.' };
  }

  const [reservationError, reservation] = await requests.reserveRoom(
    displayName,
    { signal },
  );

  if (signal.aborted) return { data: null, error: '' };
  if (reservationError || !reservation) {
    return {
      data: null,
      error: await getRequestErrorMessage(
        reservationError,
        'Could not reserve that room name.',
      ),
    };
  }

  const [error, room] = await requests.createRoom(
    {
      name: displayName,
      mode: 'server',
      roomType,
      reservationToken: reservation.token,
      settings: { ...DEFAULT_ROOM_SETTINGS, enabledSources },
    },
    { signal },
  );

  if (error || !room) {
    return {
      data: null,
      error: await getRequestErrorMessage(error, 'Could not create that room.'),
    };
  }

  return { data: room.id, error: '' };
}
