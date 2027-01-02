import type {
  CastingTokenResponse,
  CreateRoomRequestV2,
  EmptyObject,
  GeneratedPlaylistRequest,
  GeneratedRoomRequestV2,
  PlaybackStateV2,
  PlaylistItem,
  Providers,
  PublicRoomResultV3,
  PublicRoomSearch,
  PublicRoomV3,
  RoomGenerationUpdate,
  RoomNameReservation,
  RoomType,
  RoomUpdateV2,
  RoomV2,
  SessionResponseV2,
  SkipPlaylistItemResponse,
} from '@vibes/models';
import { PUBLIC_ROOM_PAGE_SIZE } from '@vibes/shared/constants';
import type {
  RoomPageEntry,
  RoomPageRequest,
  RoomPageResult,
} from '@vibes/shared/requests';
import type {
  ApiClient,
  ApiRequestOptions,
  ApiResult,
  ApiV3Client,
} from '../client';
import { createPublicRequestCache } from './cache';

const roomSummaryQueryLength = 7000;

/** Only split a single visible page if its encoded slugs exceed the URL budget. */
function roomSummaryBatches(entries: readonly Pick<PublicRoomV3, 'id'>[]) {
  const batches: string[][] = [];
  let batch: string[] = [];
  let length = 0;
  for (const { id } of entries.slice(0, PUBLIC_ROOM_PAGE_SIZE)) {
    if (
      !id ||
      id.length > 799 ||
      id.trim() !== id ||
      id.includes(',') ||
      /[\uD800-\uDFFF]/u.test(id)
    )
      continue;
    const size = encodeURIComponent(id).length + 4;
    if (batch.length && length + size > roomSummaryQueryLength) {
      batches.push(batch);
      batch = [];
      length = 0;
    }
    batch.push(id);
    length += size;
  }
  if (batch.length) batches.push(batch);
  return batches;
}

export async function getRoomSummaries(
  client: ApiV3Client,
  entries: readonly Pick<PublicRoomV3, 'id'>[],
  signal: AbortSignal,
) {
  const results = await Promise.all(
    roomSummaryBatches(entries).map((ids) =>
      client.get(
        '/rooms',
        { $search: { ids: ids.join(','), from: 0, to: ids.length - 1 } },
        { retry: 0, signal },
      ),
    ),
  );
  return {
    rooms: results.flatMap(([error, result]) => (error ? [] : result.rooms)),
    failed: results.some(([error]) => Boolean(error)),
  };
}

export function createRoomPageRequest(
  client: ApiV3Client,
  api: ApiClient,
  errorMessage: (error: Error, fallback: string) => Promise<string>,
) {
  return async function loadRoomPage(
    { from, roomType, query, saved }: RoomPageRequest,
    signal: AbortSignal,
  ): Promise<RoomPageResult> {
    if (saved) {
      // A legacy saved name containing a comma cannot be represented in the
      // summary endpoint's ID list. Keep it intact for the original state read.
      const legacy = saved
        .slice(0, PUBLIC_ROOM_PAGE_SIZE)
        .filter((room) => room.id.includes(','));
      const [result, previews] = await Promise.all([
        getRoomSummaries(client, saved, signal),
        Promise.all(
          legacy.map(async (room): Promise<RoomPageEntry> => {
            const [error, playback] = await api.v2.get(
              '/rooms/{id}/states',
              { id: room.id },
              { retry: 0, signal },
            );
            if (error) return room;
            return {
              ...room,
              currentPlaylistItem: playback.currentPlaylistItem,
              isPlaying: playback.isPlaying,
            };
          }),
        ),
      ]);
      return {
        rooms: [...result.rooms, ...previews],
        total: saved.length,
        error: result.failed ? 'Could not load room activity. Try again.' : '',
      };
    }

    const [error, result] = await client.get(
      '/rooms/public',
      {
        $search: {
          ...(roomType !== 'ALL' && { roomType }),
          ...(query !== undefined && { live: false, q: query.slice(0, 100) }),
          from,
          to: from + PUBLIC_ROOM_PAGE_SIZE - 1,
        },
      },
      { signal, retry: 0 },
    );
    return {
      rooms: result?.rooms.slice(0, PUBLIC_ROOM_PAGE_SIZE) ?? [],
      total: result?.total ?? 0,
      error: error
        ? await errorMessage(error, 'Could not load rooms. Try again.')
        : '',
    };
  };
}

export function createPublicRoomPageRequest(client: ApiV3Client) {
  const read = createPublicRequestCache<PublicRoomResultV3>(5_000);

  return (
    search: PublicRoomSearch,
    options?: ApiRequestOptions,
    prefetch = false,
  ) =>
    read(
      JSON.stringify([
        search.roomType,
        search.q,
        search.live,
        search.from,
        search.to,
      ]),
      (signal) =>
        client.get('/rooms/public', { $search: search }, { retry: 0, signal }),
      options?.signal,
      !prefetch,
    );
}

export interface RoomReadRequests {
  resolveRoom: (name: string, options?: ApiRequestOptions) => ApiResult<RoomV2>;
  fetchRoom: (roomId: string, options?: ApiRequestOptions) => ApiResult<RoomV2>;
  fetchPlaylistItems: (
    roomId: string,
    options?: ApiRequestOptions,
  ) => ApiResult<PlaylistItem[]>;
}

export function createRoomReadRequests(client: ApiClient): RoomReadRequests {
  return {
    resolveRoom: (name: string, options?: ApiRequestOptions) =>
      client.v2.get('/room-resolutions', { $search: { name } }, options),
    fetchRoom: (roomId: string, options?: ApiRequestOptions) =>
      client.v2.get('/rooms/{id}', { id: roomId }, options),
    fetchPlaylistItems: async (roomId: string, options?: ApiRequestOptions) => {
      const [error, result] = await client.v3.get(
        '/rooms/{id}/items',
        { id: roomId, $search: {} },
        options,
      );

      if (error) return [error, null];

      return [null, result.data];
    },
  };
}

export interface RoomDiscoveryRequests {
  fetchProviders: (options?: ApiRequestOptions) => ApiResult<Providers>;
  fetchPublicRooms: (
    options?: ApiRequestOptions,
    roomType?: RoomType,
  ) => ApiResult<PublicRoomV3[]>;
}

export function createRoomDiscoveryRequests(
  client: ApiClient,
): RoomDiscoveryRequests {
  return {
    fetchProviders: (options?: ApiRequestOptions) =>
      client.get('/providers', null, options),
    fetchPublicRooms: async (
      options?: ApiRequestOptions,
      roomType: RoomType = 'MUSIC',
    ) => {
      const [error, result] = await client.v3.get(
        '/rooms/public',
        {
          $search: {
            live: true,
            from: 0,
            to: PUBLIC_ROOM_PAGE_SIZE - 1,
            roomType,
          },
        },
        options,
      );

      if (error) return [error, null];

      return [null, result.rooms];
    },
  };
}

export interface RoomLifecycleRequests {
  createGeneratedRoom: (
    request: GeneratedRoomRequestV2,
    options?: ApiRequestOptions,
  ) => ApiResult<RoomV2>;
  createRoom: (
    request: CreateRoomRequestV2,
    options?: ApiRequestOptions,
  ) => ApiResult<RoomV2>;
  joinRoom: (
    roomId: string,
    password?: string,
    options?: ApiRequestOptions,
  ) => ApiResult<SessionResponseV2>;
  logOutRoomAdmin: (
    roomId: string,
    options?: ApiRequestOptions,
  ) => ApiResult<SessionResponseV2>;
  reserveRoom: (
    name?: string,
    options?: ApiRequestOptions,
  ) => ApiResult<RoomNameReservation>;
  updateRoom: (
    roomId: string,
    room: RoomUpdateV2,
    options?: ApiRequestOptions,
  ) => ApiResult<RoomV2>;
}

export function createRoomLifecycleRequests(
  client: ApiClient,
): RoomLifecycleRequests {
  return {
    createGeneratedRoom: (
      request: GeneratedRoomRequestV2,
      options?: ApiRequestOptions,
    ) => client.v2.post('/rooms/generation', null, request, options),
    createRoom: (request: CreateRoomRequestV2, options?: ApiRequestOptions) =>
      client.v2.post('/rooms', null, request, options),
    joinRoom: (roomId: string, password = '', options?: ApiRequestOptions) =>
      client.v2.post(
        '/rooms/{id}/sessions',
        { id: roomId },
        { password },
        options,
      ),
    logOutRoomAdmin: (roomId: string, options?: ApiRequestOptions) =>
      client.v2.delete('/rooms/{id}/sessions', { id: roomId }, options),
    reserveRoom: (name?: string, options?: ApiRequestOptions) =>
      client.post('/rooms/reservations', null, name ? { name } : {}, options),
    updateRoom: (
      roomId: string,
      room: RoomUpdateV2,
      options?: ApiRequestOptions,
    ) => client.v2.patch('/rooms/{id}/settings', { id: roomId }, room, options),
  };
}

export interface RoomPlaybackRequests {
  fetchPlayback: (
    roomId: string,
    options?: ApiRequestOptions,
  ) => ApiResult<PlaybackStateV2>;
  skip: (
    roomId: string,
    options?: ApiRequestOptions,
  ) => ApiResult<SkipPlaylistItemResponse>;
  updatePlayback: (
    roomId: string,
    action: 'pause' | 'play' | 'seek',
    positionMs?: number,
    options?: ApiRequestOptions,
  ) => ApiResult<PlaybackStateV2>;
}

export function createRoomPlaybackRequests(
  client: ApiClient,
): RoomPlaybackRequests {
  return {
    fetchPlayback: (roomId: string, options?: ApiRequestOptions) =>
      client.v2.get('/rooms/{id}/states', { id: roomId }, options),
    skip: (roomId: string, options?: ApiRequestOptions) =>
      client.v2.post('/rooms/{id}/skips', { id: roomId }, {}, options),
    updatePlayback: (
      roomId: string,
      action: 'pause' | 'play' | 'seek',
      positionMs?: number,
      options?: ApiRequestOptions,
    ) =>
      client.v2.put(
        '/rooms/{id}/states',
        { id: roomId },
        { action, ...(positionMs === undefined ? {} : { positionMs }) },
        options,
      ),
  };
}

export interface RoomQueueRequests {
  generatePlaylist: (
    roomId: string,
    request: GeneratedPlaylistRequest,
    options?: ApiRequestOptions,
  ) => ApiResult<RoomGenerationUpdate>;
  removePlaylistItem: (
    roomId: string,
    playlistItemId: string,
    options?: ApiRequestOptions,
  ) => ApiResult<EmptyObject>;
  vote: (
    roomId: string,
    playlistItemId: string,
    options?: ApiRequestOptions,
  ) => ApiResult<EmptyObject>;
}

export function createRoomQueueRequests(client: ApiClient): RoomQueueRequests {
  return {
    generatePlaylist: (
      roomId: string,
      request: GeneratedPlaylistRequest,
      options?: ApiRequestOptions,
    ) =>
      client.post('/rooms/{id}/generations', { id: roomId }, request, options),
    removePlaylistItem: (
      roomId: string,
      playlistItemId: string,
      options?: ApiRequestOptions,
    ) =>
      client.v3.delete(
        '/rooms/{id}/items/{itemId}',
        { id: roomId, itemId: playlistItemId },
        options,
      ),
    vote: (
      roomId: string,
      playlistItemId: string,
      options?: ApiRequestOptions,
    ) =>
      client.v3.post(
        '/rooms/{id}/items/{itemId}',
        { id: roomId, itemId: playlistItemId },
        {},
        options,
      ),
  };
}

export interface CastingRequests {
  createCastingToken: (
    roomId: string,
    options?: ApiRequestOptions,
  ) => ApiResult<CastingTokenResponse>;
}

export function createCastingRequests(client: ApiClient): CastingRequests {
  return {
    createCastingToken: (roomId: string, options?: ApiRequestOptions) =>
      client.post('/tokens/casting', null, { roomId }, options),
  };
}
