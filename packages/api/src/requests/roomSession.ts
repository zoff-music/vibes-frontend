import type { RoomSessionData } from '@vibes/models';
import { type ApiClient, api, getHttpError } from '../client';
import { getRateLimitResponse } from '../rateLimit';
import { createProvidersRequest, getProviders } from './providerRequests';

type RoomResult =
  | { status: 'ready'; session: Omit<RoomSessionData, 'pageUrl'> }
  | { status: 'resolved'; id: string }
  | { status: 'missing' }
  | { status: 'failed'; response: Response };

interface RoomOptions {
  signal: AbortSignal;
  headers?: Record<string, string>;
  fullQueue?: boolean;
}

function unavailable(): RoomResult {
  return {
    status: 'failed',
    response: new Response('Room temporarily unavailable', {
      status: 503,
      statusText: 'Room temporarily unavailable',
    }),
  };
}

export async function readRoomSession(
  client: ApiClient,
  roomId: string,
  { fullQueue = false, ...options }: RoomOptions,
): Promise<RoomResult> {
  // Only a reconnect needs the full queue to reconcile missed removals.
  const providers =
    client === api ? getProviders : createProvidersRequest(client);
  const [roomResult, queueResult, playbackResult, providerResult] =
    await Promise.all([
      client.v2.get('/rooms/{id}', { id: roomId }, options),
      client.v3.get(
        '/rooms/{id}/items',
        {
          id: roomId,
          $search: fullQueue ? {} : { from: 1, to: 12, excludeCurrent: true },
        },
        options,
      ),
      client.v2.get('/rooms/{id}/states', { id: roomId }, options),
      providers({ signal: options.signal }),
    ]);
  const [roomError, room] = roomResult;
  const [queueError, page] = queueResult;
  const [playbackError, playback] = playbackResult;
  const [providerError, sources] = providerResult;
  const limited = getRateLimitResponse([
    roomError,
    queueError,
    playbackError,
    providerError,
  ]);
  if (limited) return { status: 'failed', response: limited };
  if (roomError || !room) {
    if (!roomError || getHttpError(roomError)?.response.status !== 404)
      return unavailable();
    const [error, resolved] = await client.v2.get(
      '/room-resolutions',
      { $search: { name: roomId } },
      options,
    );
    if (resolved) return { status: 'resolved', id: resolved.id };
    const response = getRateLimitResponse([error]);
    if (response) return { status: 'failed', response };
    if (error && getHttpError(error)?.response.status !== 404)
      return unavailable();
    return { status: 'missing' };
  }
  if (queueError || !page || playbackError || providerError)
    return unavailable();

  return {
    status: 'ready',
    session: {
      room,
      playlistItems: page.data,
      ...(!fullQueue &&
        page.total > page.count && { queuedPlaylistItemCount: page.total }),
      ...(playback && { playback }),
      providers: (sources ?? []).filter(
        (provider) => room.roomType === 'MUSIC' || provider === 'youtube',
      ),
    },
  };
}
