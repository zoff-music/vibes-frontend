import type { RoomStreamSelection } from '@vibes/models';
import { afterFirstPaint } from '@vibes/shared/paint';
import { useEffect, useRef } from 'react';
import { type ApiV3Client, apiV3 } from '../client';
import {
  type RoomEventV3Callbacks,
  subscribeRoomUpdatesV3,
} from '../roomEvents';

const CLOSED: RoomEventV3Callbacks = {};

export function useRoomEventsV3(
  roomId: string | undefined,
  callbacks: RoomEventV3Callbacks,
  client: ApiV3Client = apiV3,
  { playlist, members, client: surface }: RoomStreamSelection = {},
) {
  const callbacksRef = useRef(callbacks);
  useEffect(() => {
    callbacksRef.current = callbacks;
  }, [callbacks]);

  useEffect(() => {
    if (!roomId) return;

    let active = true;
    let unsubscribe: (() => void) | null = null;
    // A closed stream can still deliver buffered events. Once this room is
    // left they must not reach the next room's callbacks.
    const live = (): RoomEventV3Callbacks =>
      active ? callbacksRef.current : CLOSED;
    void afterFirstPaint().then(() => {
      if (!active) return;

      return subscribeRoomUpdatesV3(
        client,
        roomId,
        {
          onConnected: (value) => live().onConnected?.(value),
          onGenerationUpdate: (value) => live().onGenerationUpdate?.(value),
          onHostUpdate: (value) => live().onHostUpdate?.(value),
          onPlaybackUpdate: (value) => live().onPlaybackUpdate?.(value),
          onReconnect: () => live().onReconnect?.(),
          onRoomUpdate: (value) => live().onRoomUpdate?.(value),
          onSkipVote: (value) => live().onSkipVote?.(value),
          onPlaylistItemAdded: (value) => live().onPlaylistItemAdded?.(value),
          onPlaylistItemRemoved: (value) =>
            live().onPlaylistItemRemoved?.(value),
          onPlaylistItemUpdated: (value) =>
            live().onPlaylistItemUpdated?.(value),
          onPlaylistItemsUpdate: (value) =>
            live().onPlaylistItemsUpdate?.(value),
          onPlaylistChanged: () => live().onPlaylistChanged?.(),
          onUsersUpdate: (value) => live().onUsersUpdate?.(value),
          onMembersUpdate: (value) => live().onMembersUpdate?.(value),
        },
        playlist !== undefined || members !== undefined || surface !== undefined
          ? { playlist, members, client: surface }
          : undefined,
      ).then(([error, stop]) => {
        if (!active) {
          stop?.();

          return;
        }

        if (!error && stop) unsubscribe = stop;
      });
    });

    return () => {
      active = false;
      unsubscribe?.();
    };
  }, [client, roomId, playlist, members, surface]);
}
