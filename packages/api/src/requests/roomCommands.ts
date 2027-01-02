import type { RoomCommandInput, RoomCommandResult } from '@vibes/models';
import { safeWrapAsync } from '@vibes/shared/wrap';
import { api } from '../client';
import { createErrorData } from './roomCommandError';

export async function executeRoomCommand(
  roomId: string,
  body: RoomCommandInput,
  signal: AbortSignal,
): Promise<RoomCommandResult> {
  if (
    body.intent === 'generatePlaylist' ||
    body.intent === 'addPlaylist' ||
    body.intent === 'providerItem' ||
    body.intent === 'providerPlaylist' ||
    body.intent === 'search'
  ) {
    const [error, commands] = await safeWrapAsync(preloadPlaylistCommands());
    if (error || !commands) return createErrorData(body.intent, error);
    return commands.executePlaylistCommand(roomId, body, signal);
  }

  if (body.intent === 'moderate' && body.moderation) {
    const [error] = await api.post(
      '/rooms/{id}/restrictions',
      { id: roomId },
      body.moderation,
      { retry: 0, signal },
    );
    if (error) return createErrorData(body.intent, error);
    return { intent: body.intent };
  }
  if (body.intent === 'sendMessage') {
    const [error] = await api.post(
      '/rooms/{id}/messages',
      { id: roomId },
      { text: body.text ?? '' },
      { retry: 0, signal },
    );

    if (error) return createErrorData(body.intent, error);

    return { intent: body.intent };
  }

  if (body.intent === 'joinRoom') {
    const [error, session] = await api.v2.post(
      '/rooms/{id}/sessions',
      { id: roomId },
      { password: body.password },
      { signal },
    );

    if (error || !session) {
      return createErrorData(body.intent, error);
    }

    return {
      intent: body.intent,
      room: session.room,
      session,
    };
  }

  if (body.intent === 'castingToken') {
    const [error, castingToken] = await api.post(
      '/tokens/casting',
      null,
      {
        roomId,
      },
      { signal },
    );

    if (error || !castingToken) {
      return createErrorData(body.intent, error);
    }

    return {
      casting: { roomId, token: castingToken },
      intent: body.intent,
    };
  }

  if (body.intent === 'updateRoom') {
    const [error, room] = await api.v2.patch(
      '/rooms/{id}/settings',
      { id: roomId },
      body.room ?? {},
      { signal },
    );

    if (error || !room) {
      return createErrorData(body.intent, error);
    }

    return { intent: body.intent, room };
  }

  if (body.intent === 'playback') {
    if (!body.action) {
      return { error: 'Playback action is required', intent: body.intent };
    }

    const [error, playback] = await api.v2.put(
      '/rooms/{id}/states',
      { id: roomId },
      { action: body.action, positionMs: body.positionMs },
      { signal },
    );

    if (error || !playback) {
      return createErrorData(body.intent, error);
    }

    return { intent: body.intent, playback };
  }

  if (body.intent === 'resetPlayback') {
    const [error, playback] = await api.v2.get(
      '/rooms/{id}/states',
      {
        id: roomId,
      },
      { signal },
    );

    if (error || !playback) {
      return createErrorData(body.intent, error);
    }

    return { intent: body.intent, playback };
  }

  if (body.intent === 'reportPlaybackFailure') {
    if (!body.playlistItemId) {
      return { error: 'Song is required', intent: body.intent };
    }
    const [error] = await api.v2.post(
      '/rooms/{id}/failures',
      { id: roomId },
      { playlistItemId: body.playlistItemId },
      { signal },
    );
    if (error) return createErrorData(body.intent, error);
    return { intent: body.intent };
  }

  if (body.intent === 'skip') {
    const [error, skip] = await api.v2.post(
      '/rooms/{id}/skips',
      { id: roomId },
      {
        ...(body.errorCode &&
          body.playlistItemId && {
            errorCode: body.errorCode,
            playlistItemId: body.playlistItemId,
          }),
      },
      { signal },
    );

    if (error || !skip) {
      return createErrorData(body.intent, error);
    }

    return { intent: body.intent, playback: skip.playback, skip };
  }

  if (body.intent === 'addPlaylistItem') {
    if (!body.playlistItem) {
      return { error: 'Song is required', intent: body.intent };
    }

    const [error, addPlaylistItem] = await api.v3.post(
      '/rooms/{id}/items',
      { id: roomId },
      body.playlistItem,
      { signal },
    );

    if (error || !addPlaylistItem) {
      return createErrorData(body.intent, error);
    }

    return { addPlaylistItem, intent: body.intent };
  }

  if (body.intent === 'removePlaylistItem') {
    if (!body.playlistItemId) {
      return { error: 'Song ID is required', intent: body.intent };
    }

    const [error] = await api.v3.delete(
      '/rooms/{id}/items/{itemId}',
      {
        id: roomId,
        itemId: body.playlistItemId,
      },
      { signal },
    );

    if (error) {
      return createErrorData(body.intent, error);
    }

    return { intent: body.intent };
  }

  if (body.intent === 'votePlaylistItem') {
    if (!body.playlistItemId) {
      return { error: 'Song ID is required', intent: body.intent };
    }

    const [error] = await api.v3.post(
      '/rooms/{id}/items/{itemId}',
      { id: roomId, itemId: body.playlistItemId },
      {},
      { signal },
    );

    if (error) {
      return createErrorData(body.intent, error);
    }

    return { intent: body.intent };
  }

  return { error: 'Unsupported room action', intent: body.intent };
}

export function preloadPlaylistCommands() {
  return import('./playlistCommands');
}
