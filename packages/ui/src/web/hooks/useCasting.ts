import {
  browserDebugLog,
  isTruthyFlag,
  safeWrapAsync,
  usePlaybackStore,
  useQueueStore,
  useRoomStore,
} from '@vibes/shared';
import { useCastStore } from '@vibes/shared/cast';
import { useThemeStore } from '@vibes/shared/themeStore';
import { useEffect } from 'preact/compat';
import type { RoomCommand } from '../room/commands';
import { useCastRoomHandshake } from './useCastRoomHandshake';

/**
 * Hook to integrate casting functionality with the existing playback system
 */
export const useCasting = (_roomId: string, tokenCommand: RoomCommand) => {
  const isConnected = useCastStore((state) => state.isConnected);
  const currentSession = useCastStore((state) => state.currentSession);
  const availableDevices = useCastStore((state) => state.availableDevices);
  const syncPlaybackState = useCastStore((state) => state.syncPlaybackState);
  const updateQueue = useCastStore((state) => state.updateQueue);
  const updateRoomInfo = useCastStore((state) => state.updateRoomInfo);
  const updateTheme = useCastStore((state) => state.updateTheme);

  const currentPlaylistItem = usePlaybackStore(
    (state) => state.currentPlaylistItem,
  );
  const isPlaying = usePlaybackStore((state) => state.isPlaying);
  const playbackUpdatedAt = usePlaybackStore((state) => state.updatedAt);
  const localReceiver = currentSession?.deviceId === 'local-cast-emulator';
  const queuePlaylistItems = useQueueStore((state) =>
    localReceiver ? state.playlistItems : null,
  );
  const room = useRoomStore((state) => (localReceiver ? state.room : null));
  const usersCount = useRoomStore((state) =>
    localReceiver ? state.usersCount : 0,
  );
  const resolvedTheme = useThemeStore((state) => state.resolvedTheme);

  const isLocalEmulatorEnabled = (() => {
    if (isTruthyFlag(import.meta.env.VITE_CAST_LOCAL_EMULATOR)) {
      return true;
    }

    return (
      typeof window !== 'undefined' &&
      (window.location.hostname === 'localhost' ||
        window.location.hostname === '127.0.0.1')
    );
  })();

  useEffect(() => {
    if (!isLocalEmulatorEnabled) return;

    if (isConnected) return;

    if (availableDevices.length === 0) return;

    browserDebugLog(
      '[Cast] local emulator available; waiting for user connect',
    );
  }, [isConnected, isLocalEmulatorEnabled, availableDevices.length]);

  const isSessionInitialized = useCastRoomHandshake({
    tokenCommand,
    currentSession,
    isConnected,
    roomId: _roomId,
    syncPlaybackState,
  });

  useEffect(() => {
    if (!isConnected || !currentSession || !currentPlaylistItem) return;

    if (!isSessionInitialized(currentSession.id)) return;

    const actualPositionMs = usePlaybackStore.getState().getActualPositionMs();
    browserDebugLog('[Cast] syncing playback state', {
      title: currentPlaylistItem.title,
      isPlaying,
      positionMs: actualPositionMs,
    });
    void (async () => {
      const [error] = await safeWrapAsync(
        syncPlaybackState({
          isPlaying,
          positionMs: actualPositionMs,
          currentPlaylistItem,
          updatedAt: playbackUpdatedAt,
          serverTimeMs: usePlaybackStore.getState().serverTimeMs,
        }),
      );

      if (error) {
        console.error('Failed to sync playback state:', error);
      }
    })();
  }, [
    isConnected,
    isPlaying,
    currentPlaylistItem,
    currentSession,
    isSessionInitialized,
    playbackUpdatedAt,
    syncPlaybackState,
  ]);

  useEffect(() => {
    if (!room) return;

    void (async () => {
      const [error] = await safeWrapAsync(
        updateRoomInfo({
          name: room.name,
          participantCount: usersCount,
        }),
      );

      if (error) {
        console.error('Failed to update local room info:', error);
      }
    })();
  }, [room, updateRoomInfo, usersCount]);

  useEffect(() => {
    if (!queuePlaylistItems) return;

    void (async () => {
      const [error] = await safeWrapAsync(updateQueue(queuePlaylistItems));

      if (error) {
        console.error('Failed to update local queue:', error);
      }
    })();
  }, [queuePlaylistItems, updateQueue]);

  useEffect(() => {
    if (!isConnected || !currentSession) return;

    if (!isSessionInitialized(currentSession.id)) return;

    void (async () => {
      const [error] = await safeWrapAsync(updateTheme(resolvedTheme));

      if (error) {
        console.error('Failed to update cast display theme:', error);
      }
    })();
  }, [
    currentSession,
    isConnected,
    isSessionInitialized,
    resolvedTheme,
    updateTheme,
  ]);

  return {
    castDeviceName: currentSession?.deviceName || null,
    isConnected,
  };
};
