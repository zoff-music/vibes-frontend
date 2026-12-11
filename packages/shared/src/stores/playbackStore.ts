import { type PlaybackStateV2 } from '@vibes/models';
import { create } from 'zustand';
import { getClientReferenceTimeMs } from '../utils/serverClock';

interface PlaybackStoreState extends PlaybackStateV2 {
  // Client-side computed fields
  actualPositionMs: number;
  clientReferenceTime: number;

  // Server mode local state
  localIsPlaying: boolean | null; // null means use server state, boolean means local override
  roomMode: string | null;
  hasLocalPlaybackChanges: boolean;
  resetVersion: number;
  authoritativePlayback: PlaybackStateV2;
  authoritativeClientReferenceTime: number;

  // Only clients with a ticking progress subscriber need to publish each
  // second. Hosts also use the clock to advance the queue in the background.
  positionUpdates: 'continuous' | 'host-only';
  getActualPositionMs: () => number;
  autoUpdateInterval: ReturnType<typeof setInterval> | null;
  startAutoUpdate: () => void;
  stopAutoUpdate: () => void;

  setPlaybackState: (state: PlaybackStateV2, roomMode?: string) => void;
  resetPlaybackState: (state: PlaybackStateV2, roomMode?: string) => void;
  /** Forget the room that was left so its item never plays in the next one. */
  clearPlaybackState: () => void;
  setLocalPlaybackAligned: (isAligned: boolean) => void;
  getAuthoritativePositionMs: () => number;
  setIsPlaying: (isPlaying: boolean) => void;
  setLocalPlayingState: (isPlaying: boolean, roomMode: string) => void;
  setLocalPlaybackPosition: (positionMs: number) => void;
  applyRemotePlayback: (
    isPlaying: boolean,
    positionMs: number,
    roomMode: string,
  ) => void;
  updateActualPosition: () => void;
}

let visibilityChangeListener: (() => void) | null = null;

export const usePlaybackStore = create<PlaybackStoreState>((set, get) => ({
  currentPlaylistItem: null,
  isPlaying: false,
  positionMs: 0,
  updatedAt: new Date().toISOString(),
  serverTimeMs: Date.now(),
  actualPositionMs: 0,
  clientReferenceTime: Date.now(),
  autoUpdateInterval: null,
  positionUpdates: 'continuous',
  localIsPlaying: null,
  roomMode: null,
  hasLocalPlaybackChanges: false,
  resetVersion: 0,
  authoritativePlayback: {
    currentPlaylistItem: null,
    isPlaying: false,
    positionMs: 0,
    updatedAt: new Date().toISOString(),
    serverTimeMs: Date.now(),
  },
  authoritativeClientReferenceTime: Date.now(),

  setPlaybackState: (state, roomMode) => {
    const currentState = get();
    const receivedAt = Date.now();
    const playbackReferenceTime = getPlaybackReferenceTime(state, receivedAt);
    const isSamePlaylistItem =
      currentState.currentPlaylistItem?.id === state.currentPlaylistItem?.id;
    const isSamePlaybackUpdate =
      isSamePlaylistItem && currentState.updatedAt === state.updatedAt;
    const shouldResetLocalPlayback =
      currentState.currentPlaylistItem !== null && !isSamePlaylistItem;

    if (isSamePlaybackUpdate) {
      if (roomMode && roomMode !== currentState.roomMode) {
        set({ roomMode });
        if (currentState.isPlaying) get().startAutoUpdate();
      }

      return;
    }

    // Server playback keeps advancing independently, while play/pause remains
    // a local preference across playlist item changes.
    if (roomMode === 'server' && currentState.localIsPlaying !== null) {
      set({
        ...state,
        isPlaying: currentState.localIsPlaying,
        authoritativeClientReferenceTime: playbackReferenceTime,
        authoritativePlayback: state,
        clientReferenceTime: playbackReferenceTime,
        hasLocalPlaybackChanges: isSamePlaylistItem
          ? currentState.hasLocalPlaybackChanges
          : state.isPlaying !== currentState.localIsPlaying,
        resetVersion: shouldResetLocalPlayback
          ? currentState.resetVersion + 1
          : currentState.resetVersion,
        roomMode,
      });
      get().updateActualPosition();

      if (currentState.localIsPlaying) {
        get().startAutoUpdate();
      } else {
        get().stopAutoUpdate();
      }

      return;
    }

    // Host mode or no local override - use server state
    set({
      ...state,
      authoritativeClientReferenceTime: playbackReferenceTime,
      authoritativePlayback: state,
      clientReferenceTime: playbackReferenceTime,
      hasLocalPlaybackChanges: isSamePlaylistItem
        ? currentState.hasLocalPlaybackChanges
        : false,
      localIsPlaying: null,
      resetVersion: shouldResetLocalPlayback
        ? currentState.resetVersion + 1
        : currentState.resetVersion,
      roomMode: roomMode || currentState.roomMode,
    });
    get().updateActualPosition();

    // Manage update interval based on playback state
    if (state.isPlaying) {
      get().startAutoUpdate();
    } else {
      get().stopAutoUpdate();
    }
  },

  setIsPlaying: (isPlaying) => {
    set({ isPlaying, actualPositionMs: get().getActualPositionMs() });

    if (isPlaying) {
      get().startAutoUpdate();
    } else {
      get().stopAutoUpdate();
    }
  },

  clearPlaybackState: () => {
    const now = Date.now();
    const empty: PlaybackStateV2 = {
      currentPlaylistItem: null,
      isPlaying: false,
      positionMs: 0,
      updatedAt: new Date(now).toISOString(),
      serverTimeMs: now,
    };
    set((current) => ({
      ...empty,
      actualPositionMs: 0,
      authoritativeClientReferenceTime: now,
      authoritativePlayback: empty,
      clientReferenceTime: now,
      hasLocalPlaybackChanges: false,
      localIsPlaying: null,
      resetVersion: current.resetVersion + 1,
      roomMode: null,
    }));
    get().stopAutoUpdate();
  },

  resetPlaybackState: (state, roomMode) => {
    const currentState = get();
    const receivedAt = Date.now();
    const playbackReferenceTime = getPlaybackReferenceTime(state, receivedAt);
    set({
      ...state,
      authoritativeClientReferenceTime: playbackReferenceTime,
      authoritativePlayback: state,
      clientReferenceTime: playbackReferenceTime,
      hasLocalPlaybackChanges: false,
      localIsPlaying: null,
      resetVersion: currentState.resetVersion + 1,
      roomMode: roomMode || currentState.roomMode,
    });
    get().updateActualPosition();

    if (state.isPlaying) {
      get().startAutoUpdate();

      return;
    }

    get().stopAutoUpdate();
  },

  setLocalPlaybackAligned: (isAligned) => {
    const current = get();
    if (isAligned) {
      if (!current.hasLocalPlaybackChanges && current.localIsPlaying === null) {
        return;
      }

      set({
        hasLocalPlaybackChanges: false,
        localIsPlaying: null,
      });

      return;
    }

    if (current.hasLocalPlaybackChanges) {
      return;
    }

    set({ hasLocalPlaybackChanges: true });
  },

  getAuthoritativePositionMs: () => {
    const { authoritativeClientReferenceTime, authoritativePlayback } = get();

    if (!authoritativePlayback.isPlaying) {
      return authoritativePlayback.positionMs;
    }

    const elapsedOnClient = Math.max(
      0,
      Date.now() - authoritativeClientReferenceTime,
    );
    let positionMs = authoritativePlayback.positionMs + elapsedOnClient;

    if (authoritativePlayback.currentPlaylistItem?.duration) {
      positionMs = Math.min(
        positionMs,
        authoritativePlayback.currentPlaylistItem.duration * 1000,
      );
    }

    return positionMs;
  },

  setLocalPlayingState: (isPlaying, roomMode) => {
    set({
      isPlaying,
      actualPositionMs: get().getActualPositionMs(),
      localIsPlaying: roomMode === 'server' ? isPlaying : null,
      roomMode,
    });

    if (isPlaying) {
      get().startAutoUpdate();
    } else {
      get().stopAutoUpdate();
    }
  },

  applyRemotePlayback: (isPlaying, positionMs, roomMode) => {
    const current = get();

    // A remote command must seek the provider, not merely update its clock.
    // Keep the room timeline intact so local pause/seek remains detectable.
    set({
      actualPositionMs: positionMs,
      clientReferenceTime: Date.now(),
      hasLocalPlaybackChanges: true,
      isPlaying,
      localIsPlaying: roomMode === 'server' ? isPlaying : null,
      positionMs,
      resetVersion: current.resetVersion + 1,
      roomMode,
    });

    if (isPlaying) {
      get().startAutoUpdate();

      return;
    }

    get().stopAutoUpdate();
  },

  setLocalPlaybackPosition: (positionMs) => {
    set({
      actualPositionMs: positionMs,
      clientReferenceTime: Date.now(),
      hasLocalPlaybackChanges: true,
      positionMs,
    });
  },

  getActualPositionMs: () => {
    const {
      actualPositionMs,
      clientReferenceTime,
      currentPlaylistItem,
      isPlaying,
      positionMs,
    } = get();
    if (!isPlaying) return actualPositionMs;
    const position = positionMs + Math.max(0, Date.now() - clientReferenceTime);
    return currentPlaylistItem?.duration
      ? Math.min(position, currentPlaylistItem.duration * 1000)
      : position;
  },

  updateActualPosition: () => {
    const state = get();
    const position = state.isPlaying
      ? state.getActualPositionMs()
      : state.positionMs;
    if (position !== state.actualPositionMs)
      set({ actualPositionMs: position });
  },

  startAutoUpdate: () => {
    const { autoUpdateInterval, isPlaying, positionUpdates, roomMode } = get();
    if (positionUpdates === 'host-only' && roomMode !== 'host') {
      if (autoUpdateInterval) get().stopAutoUpdate();
      return;
    }
    if (autoUpdateInterval || !isPlaying) return;

    if (typeof document !== 'undefined' && !visibilityChangeListener) {
      const handleVisibilityChange = () => {
        const { isPlaying: currentlyPlaying, roomMode } = get();
        const shouldThrottle = document.visibilityState === 'hidden';

        if (shouldThrottle && roomMode !== 'host') {
          get().stopAutoUpdate();

          return;
        }

        if (currentlyPlaying) {
          get().startAutoUpdate();
        }
      };

      document.addEventListener('visibilitychange', handleVisibilityChange);
      visibilityChangeListener = handleVisibilityChange;
    }

    if (typeof document !== 'undefined') {
      if (document.visibilityState === 'hidden' && roomMode !== 'host') {
        return;
      }
    }

    const interval = setInterval(() => {
      get().updateActualPosition();
    }, 1000);

    set({ autoUpdateInterval: interval });
  },

  stopAutoUpdate: () => {
    const { autoUpdateInterval } = get();

    if (autoUpdateInterval) {
      clearInterval(autoUpdateInterval);
      set({ autoUpdateInterval: null });
    }

    if (
      typeof document !== 'undefined' &&
      visibilityChangeListener &&
      (!get().isPlaying || get().positionUpdates === 'host-only')
    ) {
      document.removeEventListener(
        'visibilitychange',
        visibilityChangeListener,
      );
      visibilityChangeListener = null;
    }
  },
}));

function getPlaybackReferenceTime(
  state: PlaybackStateV2,
  receivedAt: number,
): number {
  if (!state.isPlaying) {
    return receivedAt;
  }

  // Replayed SSE updates retain the server time at which the playback
  // position was measured. Preserve that elapsed time instead of treating an
  // old update as though it was created when this client received it.
  return getClientReferenceTimeMs(state.serverTimeMs, receivedAt);
}
