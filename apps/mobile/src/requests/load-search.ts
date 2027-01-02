import {
  type ApiClient,
  createProviderItemRequest,
  createProviderPlaylistRequest,
  createProviderSearchRequest,
  getAPIErrorResponse,
} from '@vibes/api';
import {
  type ProviderItem,
  type ProviderPlaylist,
  providerSearchMinLength,
  type RoomV2,
  type SourceType,
} from '@vibes/models';
import {
  parseProviderItemLink,
  parseProviderPlaylistLink,
} from '@vibes/shared';
import type { RequestResult } from '@vibes/shared/requests';
import { mobileApi } from '@/lib/api';
import { isMobileProvider } from '@/lib/mobile-content';
import { roomError } from './room-error';

interface SearchOptions {
  room: Pick<RoomV2, 'id' | 'roomType'> & {
    settings: Pick<RoomV2['settings'], 'enabledSources' | 'playlistImport'>;
  };
  providers: SourceType[];
  query: string;
  provider: SourceType;
  controller?: ApiClient;
  playlistAuthorization?: string;
}

export interface SearchData {
  authenticationRequired?: boolean;
  playlist: ProviderPlaylist | null;
  provider: SourceType;
  results: ProviderItem[];
}

export async function loadSearch(
  {
    room,
    query,
    provider,
    providers,
    controller,
    playlistAuthorization,
  }: SearchOptions,
  signal: AbortSignal,
): Promise<RequestResult<SearchData>> {
  const client = controller ?? mobileApi;
  const playlistLink = parseProviderPlaylistLink(query);
  const itemLink = playlistLink ? null : parseProviderItemLink(query);
  const requestedProvider =
    playlistLink?.provider ?? itemLink?.provider ?? provider;

  if (room.roomType === 'WATCH' && requestedProvider !== 'youtube') {
    return { data: null, error: 'Watch rooms support YouTube only.' };
  }

  if (
    !isMobileProvider(requestedProvider) ||
    !providers.includes(requestedProvider) ||
    !room.settings.enabledSources.includes(requestedProvider)
  ) {
    return { data: null, error: 'This provider is disabled in this room.' };
  }

  if (playlistLink) {
    if (!room.settings.playlistImport)
      return {
        data: null,
        error: 'Playlist importing is disabled in this room.',
      };

    const source = playlistLink.sourceId ?? playlistLink.providerUrl ?? '';
    const [error, playlist] = await createProviderPlaylistRequest(client)(
      playlistLink.provider,
      source,
      room.roomType,
      { signal, playlistAuthorization },
    );

    if (error || !playlist) {
      const details = error && (await getAPIErrorResponse(error));
      if (details?.error === 'playlist_authentication_required')
        return {
          data: {
            authenticationRequired: true,
            playlist: null,
            results: [],
            provider: playlistLink.provider,
          },
          error: '',
        };
      return roomError(controller, error, 'Could not load this playlist.');
    }

    return {
      data: {
        playlist,
        provider: playlistLink.provider,
        results: playlist.items.slice(0, 100),
      },
      error: '',
    };
  }

  if (itemLink) {
    const source = itemLink.sourceId ?? itemLink.providerUrl ?? '';
    const [error, item] = await createProviderItemRequest(client)(
      itemLink.provider,
      source,
      { signal },
    );

    if (error || !item)
      return roomError(controller, error, 'Could not load this item.');

    return {
      data: { playlist: null, provider: itemLink.provider, results: [item] },
      error: '',
    };
  }

  if (query.length < providerSearchMinLength)
    return {
      data: null,
      error: `Enter at least ${providerSearchMinLength} characters to search.`,
    };

  const [error, results] = await createProviderSearchRequest(client)(
    room.id,
    provider,
    query,
    { signal },
  );

  if (error || !results) {
    return roomError(
      controller,
      error,
      `Could not search ${provider}. Try again.`,
    );
  }

  return { data: { playlist: null, provider, results }, error: '' };
}
