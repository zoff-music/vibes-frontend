/// <reference types="vite/client" />

// Global type declaration for Node.js process in browser-oriented builds.
declare const process:
  | {
      env: Record<string, string | undefined>;
    }
  | undefined;

import {
  addPlaylistItemRequestSchema,
  addPlaylistItemResponseSchema,
  addPlaylistRequestV2Schema,
  addPlaylistResponseSchema,
  castingTokenResponseSchema,
  changelogReactionRequestSchema,
  changelogReactionsSchema,
  connectedSchema,
  createCastingTokenRequestSchema,
  createMessageSchema,
  createRoomRequestV2Schema,
  createSessionRequestSchema,
  emptyObjectSchema,
  eventCursorSchema,
  generatedPlaylistRequestSchema,
  generatedRoomRequestV2Schema,
  generationStatusSchema,
  itemsQueryV3Schema,
  itemsResultV3Schema,
  mcpKeySchema,
  mcpKeyStatusSchema,
  messageResponseSchema,
  moderationRequestSchema,
  optionalRoomStreamQuerySchema,
  optionalSseQuerySchema,
  playbackFailureRequestV2Schema,
  playbackStateV2Schema,
  playlistChangedSchema,
  playlistItemIdUpdateSchema,
  playlistItemPositionUpdateSchema,
  playlistItemSchema,
  playlistItemsListSchema,
  providerItemSchema,
  providerPlaylistSchema,
  providerSearchResponseSchema,
  providersSchema,
  providerTokenSchema,
  providerURLQuerySchema,
  publicRoomResultV3Schema,
  publicRoomSearchSchema,
  remoteEventV2Schema,
  remotePairingRequestSchema,
  remotePairingV2Schema,
  remoteSessionV2Schema,
  remoteStatusV2Schema,
  remoteUpdateRequestV2Schema,
  roomActionRequestSchema,
  roomGenerationUpdateSchema,
  roomHostUpdateSchema,
  roomMembersSchema,
  roomMessageSchema,
  roomNameReservationRequestSchema,
  roomNameReservationSchema,
  roomResolutionQuerySchema,
  roomSummariesQuerySchema,
  roomTypeQuerySchema,
  roomUpdateV2Schema,
  roomV2Schema,
  searchQuerySchema,
  sessionProfileSchema,
  sessionResponseV2Schema,
  skipPlaylistItemRequestSchema,
  skipPlaylistItemResponseSchema,
  skipVoteUpdateV2Schema,
  statsV2Schema,
  updateSessionProfileRequestSchema,
  usersUpdateSchema,
} from '@vibes/models';

import {
  getHttpError,
  RequestClient,
  type RequestDefinitions,
} from 'wiretyped';

import {
  type ApiFetch,
  type ApiFetchLifecycle,
  type ApiHeadOptions,
  createApiFetchProvider,
  headApiUrl,
} from './fetchProvider';

export type { ApiFetchLifecycle };
export { getHttpError };

const API_BASE_PATH = '/api/v1';
const API_V2_BASE_PATH = '/api/v2';
const API_V3_BASE_PATH = '/api/v3';
const defaultRestTimeoutMs = 10_000;

function readEnvValue(name: string) {
  const runtimeValue =
    typeof process !== 'undefined' ? process.env?.[name] : undefined;

  if (runtimeValue) {
    return runtimeValue;
  }

  if (import.meta?.env?.[name]) {
    return import.meta.env[name];
  }

  return undefined;
}

function getRestTimeoutMs() {
  const rawTimeout =
    readEnvValue('VITE_API_REST_TIMEOUT_MS') ??
    readEnvValue('API_REST_TIMEOUT_MS');

  if (rawTimeout === 'false') {
    return false;
  }

  const parsed = Number.parseInt(rawTimeout ?? '', 10);

  if (Number.isFinite(parsed) && parsed > 0) {
    return parsed;
  }

  return defaultRestTimeoutMs;
}

function getApiUrl() {
  // If explicitly set via runtime env var (e.g. in SSR), use it first
  const runtimeApiUrl = readEnvValue('VITE_API_URL');

  if (runtimeApiUrl) {
    return runtimeApiUrl;
  }

  // If in a browser environment
  if (typeof window !== 'undefined' && window.location) {
    // The development server proxies /api to the configured backend.
    return window.location.origin;
  }

  // Fallback for non-browser environments
  return 'http://localhost:8080';
}

const API_URL = getApiUrl();
export const API_BASE_URL = `${API_URL}${API_BASE_PATH}`.replace(
  /([^:]\/)\/+/g,
  '$1',
); // Remove double slashes except after protocol

const endpoints = {
  '/changelogs/{platform}/{version}/reactions': {
    get: { response: changelogReactionsSchema },
    put: {
      request: changelogReactionRequestSchema,
      response: changelogReactionsSchema,
    },
  },
  '/generations': {
    post: {
      request: generatedRoomRequestV2Schema,
      response: generationStatusSchema,
    },
  },
  '/generations/{id}': {
    get: { response: generationStatusSchema },
  },
  '/mcp/keys': {
    get: { response: mcpKeyStatusSchema },
    post: { request: emptyObjectSchema, response: mcpKeySchema },
    delete: { response: mcpKeyStatusSchema },
  },
  '/sessions': {
    get: {
      response: sessionProfileSchema,
    },
    patch: {
      request: updateSessionProfileRequestSchema,
      response: sessionProfileSchema,
    },
  },
  '/rooms/suggestions': {
    get: {
      response: roomNameReservationSchema,
    },
  },
  '/rooms/reservations': {
    post: {
      request: roomNameReservationRequestSchema,
      response: roomNameReservationSchema,
    },
  },

  '/rooms/{id}/generations': {
    post: {
      request: generatedPlaylistRequestSchema,
      response: roomGenerationUpdateSchema,
    },
  },

  '/rooms/{id}/restrictions': {
    post: {
      request: moderationRequestSchema,
      response: moderationRequestSchema,
    },
  },
  '/rooms/{id}/messages': {
    post: { request: createMessageSchema, response: roomMessageSchema },
    sse: {
      $search: optionalSseQuerySchema,
      events: {
        connected: connectedSchema,
        message: roomMessageSchema,
        settings_activity: roomMessageSchema,
        event_cursor: eventCursorSchema,
      },
    },
  },

  '/tokens/{provider}': {
    get: {
      response: providerTokenSchema,
    },
  },
  '/authorizations/youtube': {
    get: {
      response: messageResponseSchema,
    },
  },
  '/authorizations/soundcloud': {
    get: {
      response: messageResponseSchema,
    },
  },
  '/providers': {
    get: {
      response: providersSchema,
    },
  },
  '/tokens/casting': {
    post: {
      request: createCastingTokenRequestSchema,
      response: castingTokenResponseSchema,
    },
  },
  '/remotes/{id}': {
    delete: {
      response: emptyObjectSchema,
    },
  },
} as const satisfies RequestDefinitions;

const v2Endpoints = {
  '/room-resolutions': {
    get: { $search: roomResolutionQuerySchema, response: roomV2Schema },
  },
  '/rooms': {
    post: { request: createRoomRequestV2Schema, response: roomV2Schema },
  },
  '/rooms/{id}': {
    get: { response: roomV2Schema },
  },
  '/rooms/{id}/settings': {
    patch: { request: roomUpdateV2Schema, response: roomV2Schema },
  },
  '/rooms/{id}/sessions': {
    post: {
      request: createSessionRequestSchema,
      response: sessionResponseV2Schema,
    },
    delete: { response: sessionResponseV2Schema },
  },
  '/rooms/{id}/states': {
    get: { response: playbackStateV2Schema },
    put: { request: roomActionRequestSchema, response: playbackStateV2Schema },
  },
  '/rooms/{id}/skips': {
    post: {
      request: skipPlaylistItemRequestSchema,
      response: skipPlaylistItemResponseSchema,
    },
  },
  '/rooms/{id}/failures': {
    post: {
      request: playbackFailureRequestV2Schema,
      response: playbackStateV2Schema,
    },
  },
  '/rooms/{id}/playlists': {
    post: {
      request: addPlaylistRequestV2Schema,
      response: addPlaylistResponseSchema,
    },
  },
  '/rooms/generation': {
    post: { request: generatedRoomRequestV2Schema, response: roomV2Schema },
  },
  '/rooms/{id}/search/{provider}': {
    get: { $search: searchQuerySchema, response: providerSearchResponseSchema },
  },
  '/youtube/videos/{id}': {
    get: { response: providerItemSchema },
  },
  '/youtube/playlists/{id}': {
    get: { $search: roomTypeQuerySchema, response: providerPlaylistSchema },
  },
  '/soundcloud/items': {
    get: { $search: providerURLQuerySchema, response: providerItemSchema },
  },
  '/soundcloud/items/{id}': {
    get: { response: providerItemSchema },
  },
  '/soundcloud/playlists': {
    get: { $search: providerURLQuerySchema, response: providerPlaylistSchema },
  },
  '/stats': {
    get: { $search: roomTypeQuerySchema, response: statsV2Schema },
  },
  '/remotes': {
    get: { response: remoteStatusV2Schema },
    post: {
      request: remoteUpdateRequestV2Schema,
      response: remotePairingV2Schema,
    },
  },
  '/remotes/{id}': {
    get: { response: remoteStatusV2Schema },
    patch: {
      request: remoteUpdateRequestV2Schema,
      response: emptyObjectSchema,
    },
  },
  '/remotes/{id}/sessions': {
    post: {
      request: remotePairingRequestSchema,
      response: remoteSessionV2Schema,
    },
  },
  '/remotes/{id}/events': {
    sse: {
      events: {
        remote_room_update: remoteEventV2Schema,
        remote_state_update: remoteEventV2Schema,
        remote_presentation_update: remoteEventV2Schema,
      },
    },
  },
} as const satisfies RequestDefinitions;

const v3Endpoints = {
  '/rooms': {
    get: {
      $search: roomSummariesQuerySchema,
      response: publicRoomResultV3Schema,
    },
  },
  '/rooms/{id}/items': {
    get: { $search: itemsQueryV3Schema, response: itemsResultV3Schema },
    post: {
      request: addPlaylistItemRequestSchema,
      response: addPlaylistItemResponseSchema,
    },
  },
  '/rooms/{id}/items/{itemId}': {
    post: { response: emptyObjectSchema },
    delete: { response: emptyObjectSchema },
  },
  '/rooms/public': {
    get: {
      $search: publicRoomSearchSchema,
      response: publicRoomResultV3Schema,
    },
  },
  '/rooms/{id}/events': {
    sse: {
      $search: optionalRoomStreamQuerySchema,
      events: {
        connected: connectedSchema,
        event_cursor: eventCursorSchema,
        playback_update: playbackStateV2Schema,
        playlist_changed: playlistChangedSchema,
        playlist_items_snapshot: playlistItemsListSchema,
        playlist_item_added: playlistItemSchema,
        playlist_item_updated: playlistItemPositionUpdateSchema,
        playlist_item_removed: playlistItemIdUpdateSchema,
        skip_vote: skipVoteUpdateV2Schema,
        settings_update: roomV2Schema,
        users_update: usersUpdateSchema,
        members_update: roomMembersSchema,
        generation_update: roomGenerationUpdateSchema,
        new_host: roomHostUpdateSchema,
      },
    },
  },
} as const satisfies RequestDefinitions;

export interface ApiClientOptions {
  customHeaders?: Record<string, string>;
  fetcher?: ApiFetch;
  fetchLifecycle?: ApiFetchLifecycle;
}

export type RoomExistsOptions = ApiHeadOptions;

export type ApiResult<Data> = Promise<
  [error: Error, data: null] | [error: null, data: Data]
>;

export interface ApiRequestOptions {
  signal?: AbortSignal;
}

export type ApiClient = RequestClient<typeof endpoints> & {
  v2: ApiV2Client;
  v3: ApiV3Client;
  roomExists: (
    roomID: string,
    options?: RoomExistsOptions,
  ) => Promise<[Error | null, boolean | null]>;
};

export type ApiV2Client = RequestClient<typeof v2Endpoints>;

export type ApiV3Client = RequestClient<typeof v3Endpoints>;

export function createRequestClient<const Endpoints extends RequestDefinitions>(
  baseUrl: string,
  basePath: string,
  endpoints: Endpoints,
  options: ApiClientOptions = {},
): RequestClient<Endpoints> {
  const { customHeaders = {}, fetcher, fetchLifecycle } = options;
  const normalizedBaseUrl = baseUrl.endsWith(basePath)
    ? baseUrl
    : baseUrl + basePath;
  const resolvedBaseUrl = normalizedBaseUrl.replace(/([^:]\/)\/+/g, '$1');

  return new RequestClient({
    fetchProvider: createApiFetchProvider(
      fetchLifecycle,
      fetcher,
      Object.keys(endpoints).map((endpoint) => `${basePath}${endpoint}`),
    ),
    hostname: resolvedBaseUrl,
    baseUrl: resolvedBaseUrl,
    endpoints,
    validation: true,
    fetchOpts: {
      timeout: getRestTimeoutMs(),
      // Quota/rate limits and permanent failures need caller action, not an
      // immediate retry. In particular, 503 also represents provider quota.
      retry: { limit: 2, timeout: 1_000, statusCodes: [502, 504] },
      credentials: 'include',
      headers: { ...customHeaders },
    },
  });
}

function resolveApiBaseUrl(baseUrl: string) {
  const normalized = baseUrl.endsWith(API_BASE_PATH)
    ? baseUrl
    : `${baseUrl}${API_BASE_PATH}`;

  return normalized.replace(/([^:]\/)\/+/g, '$1');
}

export function createApiClientWithBaseUrl(
  baseUrl: string,
  options: ApiClientOptions = {},
): ApiClient {
  const { customHeaders = {}, fetcher, fetchLifecycle } = options;
  const resolvedBaseUrl = resolveApiBaseUrl(baseUrl);
  const requestClient = createRequestClient(
    baseUrl,
    API_BASE_PATH,
    endpoints,
    options,
  );

  return Object.assign(requestClient, {
    v2: createApiV2ClientWithBaseUrl(
      resolvedBaseUrl.slice(0, -API_BASE_PATH.length),
      options,
    ),
    v3: createApiV3ClientWithBaseUrl(
      resolvedBaseUrl.slice(0, -API_BASE_PATH.length),
      options,
    ),
    roomExists: (roomID: string, roomExistsOptions: RoomExistsOptions = {}) => {
      const roomURL = `${resolvedBaseUrl}/rooms/${encodeURIComponent(roomID)}`;

      return headApiUrl(
        roomURL,
        {
          ...roomExistsOptions,
          headers: {
            ...customHeaders,
            ...roomExistsOptions.headers,
          },
        },
        fetchLifecycle,
        fetcher,
        `${API_BASE_PATH}/rooms/{id}`,
      );
    },
  });
}

export function createApiClient(customHeaders: Record<string, string> = {}) {
  return createApiClientWithBaseUrl(API_URL, { customHeaders });
}

export const api = /* @__PURE__ */ createApiClient();

export function createApiV2ClientWithBaseUrl(
  baseUrl: string,
  options: ApiClientOptions = {},
): ApiV2Client {
  return createRequestClient(baseUrl, API_V2_BASE_PATH, v2Endpoints, options);
}

export function createApiV3ClientWithBaseUrl(
  baseUrl: string,
  options: ApiClientOptions = {},
): ApiV3Client {
  return createRequestClient(baseUrl, API_V3_BASE_PATH, v3Endpoints, options);
}

export function createApiV3Client(
  customHeaders: Record<string, string> = {},
): ApiV3Client {
  return createApiV3ClientWithBaseUrl(API_URL, { customHeaders });
}

export const apiV3 = /* @__PURE__ */ createApiV3Client();
