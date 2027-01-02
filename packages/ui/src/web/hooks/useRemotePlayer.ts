import { useRemoteEvents } from '@vibes/api';
import type {
  RemoteEventV2,
  RemotePairingV2,
  RemoteStatusV2,
} from '@vibes/models';
import { showToast, usePlaybackStore, useRoomStore } from '@vibes/shared';
import { useCallback, useEffect, useState } from 'preact/compat';
import { subscribeRemoteReports } from '../utils/remoteReporting';
import { createEmptyRemoteStatus } from '../utils/remoteStatus';

export interface RemoteResult {
  intent: 'enable' | 'delete' | 'update' | 'unknown';
  pairing?: RemotePairingV2;
  error?: string;
}

interface RemotePlayerOptions {
  initialRemote?: RemoteStatusV2;
  result?: RemoteResult;
  partyMode: boolean;
  reportIdle: boolean;
  report: (id: string, room: string, party: boolean) => Promise<unknown>;
  openRoom?: (id: string) => void;
  setPartyMode: (enabled: boolean) => void;
}

export function useRemotePlayer({
  initialRemote,
  result,
  partyMode,
  reportIdle,
  report,
  openRoom,
  setPartyMode,
}: RemotePlayerOptions) {
  const [machineRoomId, setMachineRoomId] = useState('');
  const currentPlaylistItemId = usePlaybackStore(
    (state) => state.currentPlaylistItem?.id ?? '',
  );
  const roomMode = useRoomStore((state) => state.room?.mode);
  const applyRemotePlayback = usePlaybackStore(
    (state) => state.applyRemotePlayback,
  );
  const [remote, setRemote] = useState<RemoteStatusV2>(
    initialRemote ?? createEmptyRemoteStatus,
  );
  const [pairing, setPairing] = useState<RemotePairingV2 | null>(null);
  const [lastControlAt, setLastControlAt] = useState(0);

  const reports = Boolean(machineRoomId) || reportIdle;
  useEffect(() => {
    if (initialRemote && !result) setRemote(initialRemote);
  }, [initialRemote, result]);

  useEffect(() => {
    if (!remote.enabled || !remote.id || !reports) return;
    return subscribeRemoteReports(() =>
      report(remote.id, machineRoomId, Boolean(machineRoomId) && partyMode),
    );
  }, [remote.enabled, remote.id, reports, machineRoomId, partyMode, report]);

  useEffect(() => {
    if (!result) return;

    if (result.error) {
      showToast(result.error, 'error');

      return;
    }

    if (result.intent === 'enable' && result.pairing) {
      const nextPairing = result.pairing;
      setPairing(nextPairing);
      setRemote({
        currentRoomId: nextPairing.currentRoomId,
        currentPlaylistItemId: nextPairing.currentPlaylistItemId,
        enabled: true,
        id: nextPairing.id,
        online: true,
        paired: false,
        partyMode: nextPairing.partyMode,
        playbackIsPlaying: nextPairing.playbackIsPlaying,
        playbackObservedAt: nextPairing.playbackObservedAt,
        playbackPositionMs: nextPairing.playbackPositionMs,
      });

      return;
    }

    if (result.intent === 'delete') {
      setPairing(null);
      setRemote(createEmptyRemoteStatus());
      showToast('Remote control disabled', 'success');
    }
  }, [result]);

  const handleRemoteStateUpdate = useCallback(
    (event: RemoteEventV2) => {
      setRemote((current) => ({
        ...current,
        currentRoomId: event.roomId,
        currentPlaylistItemId: event.currentPlaylistItemId,
        online: event.online,
        paired: event.paired,
        playbackIsPlaying: event.playbackIsPlaying,
        playbackObservedAt: event.playbackObservedAt,
        partyMode: event.partyMode,
        playbackPositionMs: event.playbackPositionMs,
      }));

      if (event.paired) {
        setPairing((current) => {
          if (current) {
            showToast('Remote paired successfully', 'success');
          }

          return null;
        });
      }

      if (
        event.origin !== 'controller' ||
        event.roomId !== machineRoomId ||
        !roomMode
      ) {
        return;
      }

      setLastControlAt(Date.now());

      if (
        !event.currentPlaylistItemId ||
        event.currentPlaylistItemId === currentPlaylistItemId
      ) {
        applyRemotePlayback(
          event.playbackIsPlaying,
          event.playbackPositionMs,
          roomMode,
        );
      }
    },
    [currentPlaylistItemId, machineRoomId, roomMode, applyRemotePlayback],
  );

  useRemoteEvents({
    remoteId: remote.enabled ? remote.id : undefined,
    onRoomUpdate: (event) => {
      if (event.origin !== 'controller' || !event.roomId || !openRoom) return;
      setLastControlAt(Date.now());
      openRoom(event.roomId);
    },
    onStateUpdate: handleRemoteStateUpdate,
    onPresentationUpdate: (event) => {
      if (
        event.origin !== 'controller' ||
        !machineRoomId ||
        event.roomId !== machineRoomId
      )
        return;

      setPartyMode(event.partyMode);
    },
  });

  return { machineRoomId, setMachineRoomId, remote, pairing, lastControlAt };
}
