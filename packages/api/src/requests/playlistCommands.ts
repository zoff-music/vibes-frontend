import type { RoomCommandInput, RoomCommandResult } from '@vibes/models';
import { providerSearchMinLength } from '@vibes/models/limits';
import { api } from '../client';
import { getAPIErrorResponse } from '../rateLimit';
import {
  createProviderPlaylistRequest,
  searchProvider,
} from './providerRequests';
import { createErrorData } from './roomCommandError';

export async function executePlaylistCommand(
  roomId: string,
  body: RoomCommandInput,
  signal: AbortSignal,
): Promise<RoomCommandResult> {
  if (body.intent === 'generatePlaylist') {
    const prompt = body.prompt?.trim();

    if (!prompt) {
      return { error: 'Playlist prompt is required', intent: body.intent };
    }

    const [error, generation] = await api.post(
      '/rooms/{id}/generations',
      { id: roomId },
      { prompt },
      { signal },
    );

    if (error || !generation) {
      return createErrorData(body.intent, error);
    }

    return { generation, intent: body.intent };
  }

  if (body.intent === 'addPlaylist') {
    if (!body.playlist) {
      return { error: 'Playlist is required', intent: body.intent };
    }

    const [error, addPlaylist] = await api.v2.post(
      '/rooms/{id}/playlists',
      { id: roomId },
      body.playlist,
      { signal },
    );

    if (error || !addPlaylist) {
      return createErrorData(body.intent, error);
    }

    return { addPlaylist, intent: body.intent };
  }

  if (body.intent === 'providerItem') {
    if (!body.provider) {
      return { error: 'Provider is required', intent: body.intent };
    }

    if (body.provider === 'youtube') {
      if (!body.sourceId) {
        return { error: 'Video ID is required', intent: body.intent };
      }

      const [error, video] = await api.v2.get(
        '/youtube/videos/{id}',
        { id: body.sourceId },
        { signal },
      );

      if (error || !video) {
        return createErrorData(body.intent, error);
      }

      return {
        intent: body.intent,
        item: {
          ...video,
          source: 'youtube',
        },
      };
    }

    if (!body.providerUrl) {
      return { error: 'SoundCloud URL is required', intent: body.intent };
    }

    const [error, item] = await api.v2.get(
      '/soundcloud/items',
      { $search: { url: body.providerUrl } },
      { signal },
    );

    if (error || !item) {
      return createErrorData(body.intent, error);
    }

    return { intent: body.intent, item };
  }

  if (body.intent === 'providerPlaylist') {
    if (!body.provider) {
      return { error: 'Provider is required', intent: body.intent };
    }

    const [roomError, room] = await api.v2.get(
      '/rooms/{id}',
      { id: roomId },
      { signal },
    );

    if (roomError || !room) return createErrorData(body.intent, roomError);

    if (room.roomType === 'WATCH' && body.provider !== 'youtube') {
      return {
        error: 'Watch rooms support YouTube videos.',
        intent: body.intent,
      };
    }

    const source =
      body.provider === 'youtube' ? body.sourceId : body.providerUrl;
    if (!source)
      return { error: 'Playlist link is required', intent: body.intent };
    const [error, playlist] = await createProviderPlaylistRequest(api)(
      body.provider,
      source,
      room.roomType,
      { signal, playlistAuthorization: body.playlistAuthorization },
    );
    if (!error && playlist) return { intent: body.intent, playlist };
    const providerError = error && (await getAPIErrorResponse(error));
    if (
      signal.aborted ||
      body.provider !== 'soundcloud' ||
      providerError?.error !== 'soundcloud_playlist_invalid' ||
      !body.providerUrl
    )
      return createErrorData(body.intent, error);

    const [itemError, item] = await api.v2.get(
      '/soundcloud/items',
      { $search: { url: body.providerUrl } },
      { signal },
    );

    if (itemError || !item) {
      return createErrorData(body.intent, itemError ?? error);
    }

    return { intent: 'providerItem', item };
  }

  if (body.intent === 'search') {
    const prompt = body.prompt?.trim() ?? '';

    if (!body.provider || prompt.length < providerSearchMinLength) {
      return {
        error: `Search queries must contain at least ${providerSearchMinLength} characters`,
        intent: body.intent,
      };
    }

    const [error, searchResults] = await searchProvider(
      roomId,
      body.provider,
      prompt,
      { signal },
    );

    if (error || !searchResults) {
      return createErrorData(body.intent, error);
    }

    return { intent: body.intent, searchResults };
  }

  return { error: 'Unsupported playlist action', intent: body.intent };
}
