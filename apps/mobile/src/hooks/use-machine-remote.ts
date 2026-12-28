import { useRemoteEvents } from '@vibes/api';
import type {
  PlaybackStateV2,
  RemoteEventV2,
  RemotePairingV2,
  RemoteStatusV2,
  RoomV2,
} from '@vibes/models';
import { useMutation, useRequest } from '@vibes/shared/use-request';
import { type RefObject, useCallback, useEffect, useState } from 'react';
import { mobileApi } from '@/lib/api';
import { loadMachine } from '@/requests/load-machine';
import { updateMachine } from '@/requests/update-machine';

import { getObservedPosition } from '@/utils/observed-position';

interface UseMachineRemoteOptions {
  onRoomChange: (roomId: string) => void;
  roomMode?: RoomV2['mode'];
  setLocalPlaying: (playing: boolean, positionMs?: number) => void;
  playbackRef: RefObject<PlaybackStateV2 | null>;
  roomId: string;
  setError: (message: string) => void;
}

interface MachineRemoteActions {
  disableMachineRemote: () => Promise<void>;
  enableMachineRemote: () => Promise<void>;
}

interface MachineRemoteState {
  machinePairing: RemotePairingV2 | null;
  machineRemote: RemoteStatusV2 | null;
}

export function useMachineRemote({
  onRoomChange,
  roomMode,
  setLocalPlaying,
  playbackRef,
  roomId,
  setError,
}: UseMachineRemoteOptions): readonly [
  MachineRemoteState,
  MachineRemoteActions,
] {
  const [, remoteLoaderLoad] = useRequest(loadMachine);
  const [, remoteActionSubmit] = useMutation(updateMachine);
  const [machinePairing, setMachinePairing] = useState<RemotePairingV2 | null>(
    null,
  );
  const [machineRemote, setMachineRemote] = useState<RemoteStatusV2 | null>(
    null,
  );

  const applyMachineRemoteEvent = useCallback((event: RemoteEventV2) => {
    setMachineRemote((current) => {
      if (!current) return current;

      return {
        ...current,
        currentRoomId: event.roomId,
        currentPlaylistItemId: event.currentPlaylistItemId,
        online: event.online,
        paired: event.paired,
        playbackIsPlaying: event.playbackIsPlaying,
        playbackObservedAt: event.playbackObservedAt,
        playbackPositionMs: event.playbackPositionMs,
      };
    });

    if (event.paired) setMachinePairing(null);
  }, []);

  const refreshMachineRemote = useCallback(async () => {
    const result = await remoteLoaderLoad();

    if (!result.data) {
      setError(result.error || 'Could not load remote control status.');

      return;
    }

    const nextRemote = result.data;
    setMachineRemote(nextRemote);

    if (nextRemote.paired) setMachinePairing(null);
  }, [remoteLoaderLoad, setError]);

  const enableMachineRemote = useCallback(async () => {
    const playback = playbackRef.current;
    const result = await remoteActionSubmit({
      intent: 'enable',
      request: {
        currentPlaylistItemId: playback?.currentPlaylistItem?.id ?? '',
        playbackIsPlaying: playback?.isPlaying ?? false,
        playbackPositionMs: getObservedPosition(playback),
        roomId,
      },
    });

    if (result.data?.intent !== 'enabled') {
      setError(result.error || 'Could not enable remote control.');

      return;
    }

    const { pairing } = result.data;
    setMachinePairing(pairing);
    setMachineRemote({
      currentRoomId: pairing.currentRoomId,
      currentPlaylistItemId: pairing.currentPlaylistItemId,
      enabled: true,
      id: pairing.id,
      online: true,
      paired: false,
      partyMode: pairing.partyMode,
      playbackIsPlaying: pairing.playbackIsPlaying,
      playbackObservedAt: pairing.playbackObservedAt,
      playbackPositionMs: pairing.playbackPositionMs,
    });
    setError('');
  }, [playbackRef, remoteActionSubmit, roomId, setError]);

  const disableMachineRemote = useCallback(async () => {
    if (!machineRemote?.id) return;

    const result = await remoteActionSubmit({
      intent: 'disable',
      remoteId: machineRemote.id,
    });

    if (result.error) {
      setError(result.error);

      return;
    }

    setMachinePairing(null);
    setMachineRemote(null);
    setError('');
  }, [machineRemote?.id, remoteActionSubmit, setError]);

  useEffect(() => {
    void refreshMachineRemote();
  }, [refreshMachineRemote]);

  const handleRemoteRoomUpdate = useCallback(
    (event: RemoteEventV2) => {
      if (event.origin !== 'controller' || !event.roomId) return;

      onRoomChange(event.roomId);
    },
    [onRoomChange],
  );

  const handleRemoteStateUpdate = useCallback(
    (event: RemoteEventV2) => {
      applyMachineRemoteEvent(event);

      if (
        event.origin !== 'controller' ||
        event.roomId !== roomId ||
        roomMode !== 'server'
      ) {
        return;
      }

      const isCurrentPlaylistItem =
        !event.currentPlaylistItemId ||
        event.currentPlaylistItemId ===
          playbackRef.current?.currentPlaylistItem?.id;
      setLocalPlaying(
        event.playbackIsPlaying,
        isCurrentPlaylistItem ? event.playbackPositionMs : undefined,
      );
    },
    [applyMachineRemoteEvent, playbackRef, roomMode, roomId, setLocalPlaying],
  );

  useRemoteEvents({
    client: mobileApi,
    onRoomUpdate: handleRemoteRoomUpdate,
    onStateUpdate: handleRemoteStateUpdate,
    ...(machineRemote?.enabled ? { remoteId: machineRemote.id } : {}),
  });

  return [
    { machinePairing, machineRemote },
    {
      disableMachineRemote,
      enableMachineRemote,
    },
  ];
}
