import type { ApiClient } from '@vibes/api';
import type {
  PlaybackStateV2,
  PlaylistItem,
  RemoteStatusV2,
  RoomV2,
} from '@vibes/models';
import { useRequest, useRequestSignal } from '@vibes/shared/use-request';
import { type Dispatch, type SetStateAction, useMemo, useState } from 'react';
import {
  changeControllerRoom,
  resetControllerPosition,
  updateController,
} from '@/requests/controller';
import { skipItem, updatePlayback, updateQueue } from '@/requests/playback';

interface ControllerCommandsOptions {
  client: ApiClient | null;
  livePosition: number;
  playback: PlaybackStateV2 | null;
  remote: RemoteStatusV2 | null;
  remoteId: string;
  room: RoomV2 | null;
  setError: (message: string) => void;
  setRemote: Dispatch<SetStateAction<RemoteStatusV2 | null>>;
}

export interface ControllerCommandActions {
  setPartyMode: (enabled: boolean) => Promise<void>;
  action: (kind: 'play' | 'pause' | 'skip') => Promise<void>;
  changeRoom: () => Promise<void>;
  remove: (playlistItem: PlaylistItem) => Promise<void>;
  seek: (positionMs: number) => Promise<void>;
  resetPosition: () => Promise<void>;
  setNextRoomId: (roomId: string) => void;
  vote: (playlistItem: PlaylistItem) => Promise<void>;
}

export function useControllerCommands({
  client,
  livePosition,
  playback,
  remote,
  remoteId,
  room,
  setError,
  setRemote,
}: ControllerCommandsOptions): readonly [string, ControllerCommandActions] {
  const [nextRoomId, setNextRoomId] = useState('');
  const controller = client ? { client, remoteId } : null;
  const roomId = room?.id === remote?.currentRoomId ? room?.id : undefined;
  const player = useMemo(
    () => (client && roomId ? { id: roomId, controller: client } : null),
    [client, roomId],
  );
  const owner = player ?? client;
  const [, start] = useRequestSignal(owner);
  const [, sendPlayback] = useRequest(updatePlayback, owner);
  const [, sendSkip] = useRequest(skipItem, owner);
  const [, sendQueue] = useRequest(updateQueue, owner);

  const hasHostAuthority =
    room?.mode === 'host' &&
    Boolean(room.userId) &&
    room.hostId === room.userId;
  const action = async (kind: 'play' | 'pause' | 'skip') => {
    if (!player || !controller) return;
    if (kind === 'skip' || hasHostAuthority) {
      const result =
        kind === 'skip'
          ? await sendSkip(player)
          : await sendPlayback(player, kind, undefined);
      if (result) setError(result.error);
      return;
    }
    const signal = start();
    const isPlaying = kind === 'play';
    const error = await updateController(
      controller,
      {
        currentPlaylistItemId: playback?.currentPlaylistItem?.id ?? '',
        playbackIsPlaying: isPlaying,
        playbackPositionMs: livePosition,
      },
      signal,
    );
    if (signal.aborted) return;
    setError(error);
    if (error) return;
    setRemote((current) =>
      current?.id === remoteId && current.currentRoomId === player.id
        ? {
            ...current,
            playbackIsPlaying: isPlaying,
            playbackObservedAt: new Date().toISOString(),
            playbackPositionMs: livePosition,
          }
        : current,
    );
  };

  const queue = async (action: 'vote' | 'remove', item: PlaylistItem) => {
    if (!player) return;
    const result = await sendQueue(player, action, item.id);
    if (result) setError(result.error);
  };

  const seek = async (positionMs: number) => {
    if (!player || (room?.mode === 'host' && !hasHostAuthority)) return;
    const result = await sendPlayback(player, 'seek', positionMs);
    if (result) setError(result.error);
  };

  const resetPosition = async () => {
    if (
      !player ||
      !controller ||
      !playback?.currentPlaylistItem ||
      hasHostAuthority
    )
      return;
    const signal = start();
    const error = await resetControllerPosition(controller, player.id, signal);
    if (!signal.aborted) setError(error);
  };

  const changeRoom = async () => {
    if (!controller) return;
    const name = nextRoomId.trim();
    if (!name) {
      setError('Enter the room name to control.');
      return;
    }
    const signal = start();
    const error = await changeControllerRoom(controller, name, signal);
    if (signal.aborted) return;
    setError(error);
    if (!error) setNextRoomId('');
  };

  const setPartyMode = async (enabled: boolean) => {
    if (!player || !controller) return;
    const signal = start();
    const error = await updateController(
      controller,
      { roomId: player.id, partyMode: enabled },
      signal,
    );
    if (!signal.aborted) setError(error);
  };

  return [
    nextRoomId,
    {
      action,
      changeRoom,
      remove: (item) => queue('remove', item),
      resetPosition,
      seek,
      setNextRoomId,
      setPartyMode,
      vote: (item) => queue('vote', item),
    },
  ];
}
