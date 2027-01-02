import { type ApiClient, useRemoteEvents, useRoomEventsV3 } from '@vibes/api';
import {
  type PlaybackStateV2,
  type PlaylistItem,
  type PlaylistItemIdUpdate,
  type PlaylistItemPositionUpdate,
  type RemoteEventV2,
  type RemoteSessionV2,
  type RemoteStatusV2,
  type RoomV2,
} from '@vibes/models';
import { synchronizeServerClock, usePlaybackDrift } from '@vibes/shared';
import { useRequestSignal } from '@vibes/shared/use-request';
import type { BarcodeScanningResult } from 'expo-camera';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useControllerCommands } from '@/hooks/use-controller-commands';
import { useControllerPairing } from '@/hooks/use-controller-pairing';
import { useLivePosition } from '@/hooks/use-live-position';
import {
  filterMobilePlaylistItems,
  isMobileProvider,
  normalizeMobilePlayback,
  normalizeMobileRoom,
  positionMobilePlaylistItem,
} from '@/lib/mobile-content';
import {
  useControllerSessionActions,
  useRoomSession,
} from '@/providers/app-provider';
import { loadController } from '@/requests/load-controller';

export interface ControllerRemoteActions {
  setPartyMode: (enabled: boolean) => Promise<void>;
  action: (kind: 'play' | 'pause' | 'skip') => Promise<void>;
  changeRoom: () => Promise<void>;
  disconnect: () => Promise<void>;
  handleScan: (result: BarcodeScanningResult) => void;
  openScanner: () => Promise<void>;
  resetScan: () => void;
  resetPosition: () => Promise<void>;
  pair: () => Promise<void>;
  pairWithToken: (remoteId: string, pairingToken: string) => Promise<void>;
  refresh: () => Promise<void>;
  remove: (playlistItem: PlaylistItem) => Promise<void>;
  seek: (positionMs: number) => Promise<void>;
  setNextRoomId: (roomId: string) => void;
  setPairingCode: (code: string) => void;
  setRemoteId: (remoteId: string) => void;
  setScannerVisible: (visible: boolean) => void;
  setSettingsVisible: (visible: boolean) => void;
  vote: (playlistItem: PlaylistItem) => Promise<void>;
}

export interface ControllerRemoteState {
  client: ApiClient | null;
  error: string;
  livePosition: number;
  canResetPosition: boolean;
  nextRoomId: string;
  pairingCode: string;
  pairing: boolean;
  scanDetected: boolean;
  playback: PlaybackStateV2 | null;
  queuedPlaylistItems: PlaylistItem[];
  remote: RemoteStatusV2 | null;
  remoteId: string;
  room: RoomV2 | null;
  scannerVisible: boolean;
  settingsVisible: boolean;
}

export function useControllerRemote(): readonly [
  ControllerRemoteState,
  ControllerRemoteActions,
] {
  const { controllerRemote } = useRoomSession();
  const { activateControllerRemote, clearControllerRemote, setControllerRoom } =
    useControllerSessionActions();
  const [remote, setRemote] = useState<RemoteStatusV2 | null>(null);
  const [room, setRoom] = useState<RoomV2 | null>(null);
  const [playlistItems, setPlaylistItems] = useState<PlaylistItem[]>([]);
  const [playback, setPlayback] = useState<PlaybackStateV2 | null>(null);
  const [error, setError] = useState('');
  const [settingsVisible, setSettingsVisible] = useState(false);
  const handlePaired = useCallback(
    async (
      remoteId: string,
      { controllerToken, ...status }: RemoteSessionV2,
    ) => {
      setRemote(status);
      await activateControllerRemote(
        remoteId,
        controllerToken,
        status.currentRoomId,
      );
    },
    [activateControllerRemote],
  );
  const [
    { pairingCode, pairing, scanDetected, remoteId, scannerVisible },
    {
      clearCredentials,
      handleScan,
      openScanner,
      resetScan,
      pair,
      pairWithToken,
      setPairingCode,
      setRemoteId,
      setScannerVisible,
    },
  ] = useControllerPairing({
    onPaired: handlePaired,
    session: controllerRemote,
    setError,
  });
  const client =
    !pairing && controllerRemote?.id === remoteId
      ? controllerRemote.client
      : null;
  const [cancelRefresh, startRefresh] = useRequestSignal(client);
  const livePosition = useLivePosition(
    remote?.playbackPositionMs ?? 0,
    remote?.playbackIsPlaying ?? false,
    playback?.currentPlaylistItem?.duration ?? 0,
    remote?.playbackObservedAt
      ? Date.parse(remote.playbackObservedAt)
      : undefined,
  );
  const roomPosition = useLivePosition(
    playback?.positionMs ?? 0,
    playback?.isPlaying ?? false,
    playback?.currentPlaylistItem?.duration ?? 0,
    playback?.serverTimeMs,
  );
  const outOfSync = Boolean(
    remote?.online &&
      playback?.currentPlaylistItem &&
      remote.playbackObservedAt &&
      !(room?.mode === 'host' && room.hostId === room.userId) &&
      (remote.currentPlaylistItemId !== playback.currentPlaylistItem.id ||
        remote.playbackIsPlaying !== playback.isPlaying ||
        Math.abs(livePosition - roomPosition) > 5_000),
  );
  const canResetPosition = usePlaybackDrift(
    outOfSync,
    `${remoteId}:${room?.id ?? ''}:${playback?.currentPlaylistItem?.id ?? ''}:${playback?.isPlaying ?? false}`,
  );
  const [
    nextRoomId,
    {
      action,
      changeRoom,
      remove,
      resetPosition,
      seek,
      setNextRoomId,
      setPartyMode,
      vote,
    },
  ] = useControllerCommands({
    client,
    livePosition,
    playback,
    remote,
    remoteId,
    room,
    setError,
    setRemote,
  });
  const queuedPlaylistItems = playback?.currentPlaylistItem
    ? playlistItems.filter(
        (playlistItem) => playlistItem.id !== playback.currentPlaylistItem?.id,
      )
    : playlistItems;

  const refresh = useCallback(async () => {
    if (!client) return;

    const signal = startRefresh();
    const result = await loadController(client, remoteId, signal);
    if (signal.aborted) return;

    if (!result.data) {
      if (result.error === invalidRemoteError) {
        clearCredentials();
        setRemote(null);
        setRoom(null);
        setPlaylistItems([]);
        setPlayback(null);
        await clearControllerRemote();
      }

      setError(
        result.error === invalidRemoteError
          ? 'Remote pairing expired. Pair the remote again.'
          : result.error || 'Remote is unavailable.',
      );

      return;
    }

    const { remote: nextRemote, snapshot } = result.data;
    setRemote(nextRemote);

    setControllerRoom(remoteId, nextRemote.currentRoomId);

    if (!nextRemote.currentRoomId) {
      setRoom(null);
      setPlaylistItems([]);
      setPlayback(null);
      setError('');

      return;
    }

    if (!snapshot) return;

    setRoom(snapshot.room);
    setPlaylistItems(snapshot.playlistItems);
    synchronizeServerClock(snapshot.playback.serverTimeMs);
    setPlayback(snapshot.playback);
    setError('');
  }, [
    setControllerRoom,
    clearControllerRemote,
    clearCredentials,
    client,
    remoteId,
    startRefresh,
  ]);

  useEffect(() => {
    void refresh();
    return cancelRefresh;
  }, [refresh, cancelRefresh]);

  const handleRemoteRoomUpdate = useCallback(
    (event: RemoteEventV2) => {
      if (!event.roomId || event.roomId === remote?.currentRoomId) return;

      void refresh();
    },
    [refresh, remote?.currentRoomId],
  );

  const handleRemoteStateUpdate = useCallback(
    (event: RemoteEventV2) => {
      if (event.origin !== 'machine') return;

      if (event.roomId !== (room?.id ?? '')) void refresh();

      setRemote((current) => {
        if (!current) return current;

        return {
          ...current,
          currentRoomId: event.roomId,
          currentPlaylistItemId: event.currentPlaylistItemId,
          online: event.online,
          paired: event.paired,
          playbackIsPlaying: event.playbackIsPlaying,
          playbackObservedAt: event.playbackObservedAt,
          partyMode: event.partyMode,
          playbackPositionMs: event.playbackPositionMs,
        };
      });
    },
    [refresh, room?.id],
  );

  useRemoteEvents({
    controller: true,
    onRoomUpdate: handleRemoteRoomUpdate,
    onStateUpdate: handleRemoteStateUpdate,
    ...(client && { client, remoteId }),
  });

  const roomEventCallbacks = useMemo(
    () => ({
      onConnected: synchronizeServerClock,
      onPlaybackUpdate: (nextPlayback: PlaybackStateV2) => {
        synchronizeServerClock(nextPlayback.serverTimeMs);
        setPlayback(normalizeMobilePlayback(nextPlayback));
      },
      onReconnect: () => void refresh(),
      onRoomUpdate: (nextRoom: RoomV2) =>
        setRoom(normalizeMobileRoom(nextRoom)),
      onPlaylistItemAdded: (playlistItem: PlaylistItem) => {
        if (!isMobileProvider(playlistItem.sourceType)) return;

        setPlaylistItems((current) => {
          if (current.some((item) => item.id === playlistItem.id))
            return current;

          return [...current, playlistItem];
        });
      },
      onPlaylistItemRemoved: ({ id }: PlaylistItemIdUpdate) => {
        setPlaylistItems((current) =>
          current.filter((playlistItem) => playlistItem.id !== id),
        );
      },
      onPlaylistItemUpdated: ({
        playlistItem,
        position,
      }: PlaylistItemPositionUpdate) => {
        setPlaylistItems((current) =>
          positionMobilePlaylistItem(current, playlistItem, position),
        );
      },
      onPlaylistItemsUpdate: (nextPlaylistItems: PlaylistItem[]) =>
        setPlaylistItems(filterMobilePlaylistItems(nextPlaylistItems)),
      onUsersUpdate: (count: number) => {
        setRoom((current) => {
          if (!current) return current;

          return { ...current, userCount: count };
        });
      },
    }),
    [refresh],
  );
  useRoomEventsV3(
    client ? remote?.currentRoomId || undefined : undefined,
    roomEventCallbacks,
    client?.v3,
  );

  const disconnect = async () => {
    setRemote(null);
    clearCredentials();
    setRoom(null);
    setPlaylistItems([]);
    setPlayback(null);
    await clearControllerRemote();
  };

  return [
    {
      client,
      error,
      livePosition,
      canResetPosition,
      nextRoomId,
      pairingCode,
      pairing,
      scanDetected,
      playback,
      queuedPlaylistItems,
      remote,
      remoteId,
      room,
      scannerVisible,
      settingsVisible,
    },
    {
      action,
      setPartyMode,
      changeRoom,
      disconnect,
      handleScan,
      openScanner,
      resetScan,
      resetPosition,
      pair,
      pairWithToken,
      refresh,
      remove,
      seek,
      setNextRoomId,
      setPairingCode,
      setRemoteId,
      setScannerVisible,
      setSettingsVisible,
      vote,
    },
  ];
}

const invalidRemoteError = 'REMOTE_CREDENTIALS_INVALID';
