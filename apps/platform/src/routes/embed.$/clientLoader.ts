import type { ClientLoaderFunctionArgs } from '@kasperrt/smolter/preact';
import { type ApiClient, getHttpError } from '@vibes/api';
import { parseColorScheme } from '@vibes/shared';
import { embedApi } from './utils/embedApi';
import { embedRoomId } from './utils/embedRoom';
import { embedQueuePageSize } from './utils/queue';

export function clientLoader({ request, reason }: ClientLoaderFunctionArgs) {
  if (reason === 'fetcher') return loadQueuePage(request);
  return loadEmbedRoom(request, embedApi);
}

async function loadQueuePage(request: Request) {
  const url = new URL(request.url);
  const roomId = embedRoomId(url);
  const from = Number(url.searchParams.get('from'));
  const to = Number(url.searchParams.get('to'));
  if (
    !roomId ||
    !Number.isSafeInteger(from) ||
    !Number.isSafeInteger(to) ||
    from < 1 ||
    to < from
  ) {
    throw new Response('Invalid queue range', { status: 400 });
  }
  const [error, page] = await embedApi.v3.get(
    '/rooms/{id}/items',
    { id: roomId, $search: { from, to, excludeCurrent: true } },
    { signal: request.signal, retry: 0 },
  );
  return { roomId, page: error ? null : page };
}

export type EmbedQueuePage = Awaited<ReturnType<typeof loadQueuePage>>;

export async function loadEmbedRoom(
  request: Request,
  client: ApiClient,
  cookie?: string | null,
) {
  const requestUrl = new URL(request.url);
  const roomId = embedRoomId(requestUrl);
  if (!roomId) throw new Response('Room not found', { status: 404 });

  const player = requestUrl.searchParams.get('player') !== 'false';
  const playlist = requestUrl.searchParams.get('playlist') !== 'false';
  const options = {
    signal: request.signal,
    headers: { 'X-Zoff-Embed': 'true', ...(cookie && { Cookie: cookie }) },
  };
  const [roomResult, playlistItemsResult, playbackResult, providersResult] =
    await Promise.all([
      client.v2.get('/rooms/{id}', { id: roomId }, options),
      playlist &&
        client.v3.get(
          '/rooms/{id}/items',
          {
            id: roomId,
            $search: { from: 1, to: embedQueuePageSize, excludeCurrent: true },
          },
          options,
        ),
      client.v2.get('/rooms/{id}/states', { id: roomId }, options),
      player && client.get('/providers', null, options),
    ]);

  const [roomError, room] = roomResult;
  const [playlistItemsError, playlistItems] = playlistItemsResult || [
    null,
    null,
  ];
  const [playbackError, playback] = playbackResult;
  const [providersError, providers] = providersResult || [null, null];

  if (
    roomError ||
    playlistItemsError ||
    playbackError ||
    providersError ||
    !room
  ) {
    const roomStatus = roomError
      ? getHttpError(roomError)?.response.status
      : null;

    if (roomStatus === 404) {
      throw new Response('Room not found', { status: 404 });
    }

    throw new Response('Embedded room temporarily unavailable', {
      status: 503,
      statusText: 'Embedded room temporarily unavailable',
    });
  }

  return {
    room,
    roomId,
    playlistItems: playlistItems?.data ?? [],
    queueTotal: playlistItems?.total ?? 0,
    playback: playback ?? undefined,
    providers: (providers ?? []).filter(
      (provider) => room.roomType === 'MUSIC' || provider === 'youtube',
    ),
    options: {
      autoplay: requestUrl.searchParams.get('autoplay') === 'true',
      player,
      playlist,
      skip: requestUrl.searchParams.get('skip') !== 'false',
      vote: requestUrl.searchParams.get('vote') !== 'false',
      theme: parseColorScheme(requestUrl.searchParams.get('theme')),
    },
  };
}
