import { useFetcher } from '@kasperrt/smolter/preact';
import {
  type PlaylistItem,
  type RoomHostUpdate,
  type RoomV2,
} from '@vibes/models';
import {
  synchronizeServerClock,
  usePlaybackStore,
  useQueueStore,
  useRoomStore,
} from '@vibes/shared';
import { markPlaybackGestureUnlocked } from '@vibes/ui/web';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'preact/compat';
import type { EmbedActionData } from '../clientAction';
import type { EmbedLoaderData } from '../loader';
import { useEmbedQueue } from './use-embed-queue';

interface EmbedToast {
  message: string;
  type: 'success' | 'error' | 'info';
}

export function useEmbedRoomState(
  loaderData: EmbedLoaderData,
  visible: boolean,
) {
  const storedRoom = useRoomStore((state) => state.room);
  const storedPlaylistItems = useQueueStore((state) => state.playlistItems);
  const storedCurrentPlaylistItem = usePlaybackStore(
    (state) => state.currentPlaylistItem,
  );
  const storedIsPlaying = usePlaybackStore((state) => state.isPlaying);
  const storedHasLocalPlaybackChanges = usePlaybackStore(
    (state) => state.hasLocalPlaybackChanges,
  );
  const storedPositionMs = usePlaybackStore((state) => state.actualPositionMs);
  const setRoom = useRoomStore((state) => state.setRoom);
  const setHost = useRoomStore((state) => state.setHost);
  const setUsersCount = useRoomStore((state) => state.setUsersCount);
  const queue = useEmbedQueue(loaderData, visible);
  const { refresh } = queue;
  const setPlaybackState = usePlaybackStore((state) => state.setPlaybackState);
  const [hydratedRoomId, setHydratedRoomId] = useState<string | null>(null);
  const isRoomHydrated = hydratedRoomId === loaderData.roomId;
  const room = isRoomHydrated && storedRoom ? storedRoom : loaderData.room;
  const playlistItems = isRoomHydrated
    ? storedPlaylistItems
    : loaderData.playlistItems;
  const currentPlaylistItem = isRoomHydrated
    ? storedCurrentPlaylistItem
    : (loaderData.playback?.currentPlaylistItem ?? null);
  const isPlaying = isRoomHydrated
    ? storedIsPlaying
    : (loaderData.playback?.isPlaying ?? false);
  const positionMs = isRoomHydrated
    ? storedPositionMs
    : (loaderData.playback?.positionMs ?? 0);

  const sseCallbacks = useMemo(
    () => ({
      onConnected: synchronizeServerClock,
      onHostUpdate: ({ userId }: RoomHostUpdate) => setHost(userId),
      onPlaybackUpdate: (playback: EmbedLoaderData['playback']) => {
        if (!playback) return;

        if (
          usePlaybackStore.getState().currentPlaylistItem?.id !==
          playback.currentPlaylistItem?.id
        )
          refresh();
        setPlaybackState(playback, useRoomStore.getState().room?.mode);
      },
      onRoomUpdate: setRoom,
      onPlaylistChanged: refresh,
      // Older servers deliver item events instead of the change signal.
      onPlaylistItemAdded: refresh,
      onPlaylistItemRemoved: refresh,
      onPlaylistItemUpdated: refresh,
      onPlaylistItemsUpdate: refresh,
      onUsersUpdate: setUsersCount,
    }),
    [refresh, setHost, setPlaybackState, setRoom, setUsersCount],
  );

  useEffect(() => {
    setRoom(loaderData.room);

    if (loaderData.playback) {
      setPlaybackState(loaderData.playback, loaderData.room.mode);
    }

    setHydratedRoomId(loaderData.roomId);
  }, [loaderData, setPlaybackState, setRoom]);

  return {
    currentPlaylistItem,
    hasLocalPlaybackChanges: isRoomHydrated
      ? storedHasLocalPlaybackChanges
      : false,
    isPlaying,
    positionMs,
    queue,
    sseCallbacks,
    room,
    playlistItems,
  };
}

interface EmbedActionOptions {
  roomMode: RoomV2['mode'];
}

export function useEmbedRoomActions({ roomMode }: EmbedActionOptions) {
  const fetcher = useFetcher<EmbedActionData>();
  const resetPlaybackState = usePlaybackStore(
    (state) => state.resetPlaybackState,
  );
  const setPlaybackState = usePlaybackStore((state) => state.setPlaybackState);
  const roomModeRef = useRef(roomMode);
  const [toast, setToast] = useState<EmbedToast | null>(null);

  useEffect(() => {
    roomModeRef.current = roomMode;
  }, [roomMode]);

  useEffect(() => {
    if (fetcher.state !== 'idle' || !fetcher.data) return;

    if (fetcher.data.error) {
      setToast({ message: fetcher.data.error, type: 'error' });

      return;
    }

    if (fetcher.data.intent === 'resetPlayback' && fetcher.data.playback) {
      resetPlaybackState(fetcher.data.playback, roomModeRef.current);

      return;
    }

    if (fetcher.data.playback) {
      setPlaybackState(fetcher.data.playback, roomModeRef.current);
    }

    setToast({
      message: fetcher.data.intent === 'skip' ? 'Skip requested' : 'Vote added',
      type: 'success',
    });
  }, [fetcher.data, fetcher.state, resetPlaybackState, setPlaybackState]);

  useEffect(() => {
    if (!toast) return;

    const timeout = window.setTimeout(() => setToast(null), 2500);

    return () => window.clearTimeout(timeout);
  }, [toast]);

  const submit = useCallback(
    (
      intent: 'resetPlayback' | 'skip' | 'votePlaylistItem',
      playlistItemId?: string,
    ) => {
      fetcher.submit(
        { intent, ...(playlistItemId ? { playlistItemId } : {}) },
        { encType: 'application/json', method: 'post' },
      );
    },
    [fetcher],
  );

  return {
    dismissToast: () => setToast(null),
    handleReset: () => submit('resetPlayback'),
    handleSkip: () => submit('skip'),
    handleVote: (playlistItemId: string) =>
      submit('votePlaylistItem', playlistItemId),
    toast,
  };
}

interface EmbedPlaybackOptions {
  autoplay: boolean;
  canPlay: boolean;
  canSkip: boolean;
  currentPlaylistItem: PlaylistItem | null;
  isPlaying: boolean;
  onSkip: () => void;
  roomId: string;
  roomMode: RoomV2['mode'];
}

export function useEmbedLocalPlayback({
  autoplay,
  canPlay,
  canSkip,
  currentPlaylistItem,
  isPlaying,
  onSkip,
  roomId,
  roomMode,
}: EmbedPlaybackOptions) {
  const [hasLocalPlayerInteraction, setHasLocalPlayerInteraction] =
    useState(false);
  const started = autoplay || hasLocalPlayerInteraction;
  const autoplayRoomIdRef = useRef<string | null>(null);
  const [isPlaybackBlocked, setIsPlaybackBlocked] = useState(false);
  const setLocalPlaybackAligned = usePlaybackStore(
    (state) => state.setLocalPlaybackAligned,
  );
  const setLocalPlayingState = usePlaybackStore(
    (state) => state.setLocalPlayingState,
  );

  useEffect(() => {
    if (!autoplay || !canPlay || autoplayRoomIdRef.current === roomId) return;

    autoplayRoomIdRef.current = roomId;
    setLocalPlayingState(true, roomMode);
  }, [autoplay, canPlay, roomId, roomMode, setLocalPlayingState]);

  useEffect(() => {
    if (
      autoplay ||
      hasLocalPlayerInteraction ||
      !currentPlaylistItem?.id ||
      !isPlaying
    )
      return;

    setLocalPlayingState(false, roomMode);
  }, [
    autoplay,
    currentPlaylistItem?.id,
    hasLocalPlayerInteraction,
    isPlaying,
    roomMode,
    setLocalPlayingState,
  ]);

  const handleLocalPlay = useCallback(() => {
    setIsPlaybackBlocked(false);
    setHasLocalPlayerInteraction(true);
    setLocalPlayingState(true, roomMode);
  }, [roomMode, setLocalPlayingState]);

  const handlePlay = useCallback(() => {
    markPlaybackGestureUnlocked();
    handleLocalPlay();
  }, [handleLocalPlay]);

  const handlePause = useCallback(() => {
    setHasLocalPlayerInteraction(true);
    setLocalPlayingState(false, roomMode);
  }, [roomMode, setLocalPlayingState]);
  const handlePlayPause = useCallback(() => {
    if (started && isPlaying && !isPlaybackBlocked) {
      handlePause();

      return;
    }

    handlePlay();
  }, [started, handlePause, handlePlay, isPlaying, isPlaybackBlocked]);
  const handleLocalAlignmentChange = useCallback(
    (isAligned: boolean) => {
      if (!autoplay && !hasLocalPlayerInteraction) return;

      setLocalPlaybackAligned(isAligned);
    },
    [autoplay, hasLocalPlayerInteraction, setLocalPlaybackAligned],
  );
  const handleNeedsUserGestureChange = setIsPlaybackBlocked;

  return {
    mediaSession: {
      canPlay,
      canSkip,
      currentPlaylistItem,
      isPlaying,
      onPause: handlePause,
      onPlay: handlePlay,
      onSkip,
    },
    handleLocalAlignmentChange,
    handleNeedsUserGestureChange,
    handleLocalPlayerInteraction: () => setHasLocalPlayerInteraction(true),
    handlePlay,
    handleLocalPlay,
    handlePlayPause,
    started,
    isPlaybackBlocked,
  };
}
