import type { PlaylistItem } from '@vibes/models';
import { useCallback, useEffect, useRef } from 'react';
import { usePlaybackStore } from '../stores/playbackStore';
import { isCallResume } from '../utils/callResume';
import { safeWrap, safeWrapAsync } from '../wrap';
import { configureMediaSessionActions } from './mediaSessionActions';
import { MediaSessionBridge } from './mediaSessionBridge';
import { mediaSessionPosition } from './mediaSessionPosition';

interface UseMediaSessionProps {
  canPlay: boolean;
  canSkip: boolean;
  currentPlaylistItem: PlaylistItem | null;
  isPlaying: boolean;
  onPause: () => void;
  onPlay: () => void;
  onSkip: () => void;
  onPrevious?: () => void;
}

export function useMediaSession({
  canPlay,
  canSkip,
  currentPlaylistItem,
  isPlaying,
  onPause,
  onPlay,
  onSkip,
  onPrevious,
}: UseMediaSessionProps) {
  const bridgeRef = useRef<MediaSessionBridge | null>(null);
  const playingRef = useRef(isPlaying);
  playingRef.current = isPlaying;
  const playlistItemId = currentPlaylistItem?.id;
  const hasPlaylistItem = Boolean(playlistItemId);
  const duration = currentPlaylistItem?.duration ?? 0;
  const userAgent = typeof navigator === 'undefined' ? '' : navigator.userAgent;
  const gecko = userAgent.includes('Firefox/');
  // WebView2 uses the Media Session timeline like Chrome. Reuse the small
  // silent loop across tracks instead of rebuilding a track-length WAV.
  const bridgeDuration =
    gecko ||
    (userAgent.includes('ZoffDesktop/') && !userAgent.includes('Windows NT'))
      ? duration
      : undefined;
  const title = currentPlaylistItem?.title;
  const publisher = currentPlaylistItem?.publisher;
  const thumbnailUrl = currentPlaylistItem?.thumbnailUrl;
  const installActionsRef = useRef<() => void>(() => {});
  const pauseRef = useRef(onPause);
  const playRef = useRef(onPlay);
  const skipRef = useRef(onSkip);
  const previousRef = useRef(onPrevious);
  const hasPreviousAction = Boolean(onPrevious);

  useEffect(() => {
    if (!hasPlaylistItem || !('mediaSession' in navigator)) return;
    const bridge = new MediaSessionBridge({ duration: bridgeDuration, gecko });
    bridgeRef.current = bridge;
    if (playingRef.current) void safeWrapAsync(bridge.play());
    const resume = () => {
      installActionsRef.current();
      if (playingRef.current && bridge.paused) {
        void safeWrapAsync(bridge.play());
      }
    };
    // Autoplay may be blocked until the first user gesture in the room.
    document.addEventListener('pointerdown', resume, true);
    document.addEventListener('keydown', resume, true);
    window.addEventListener('focus', resume);
    return () => {
      document.removeEventListener('pointerdown', resume, true);
      document.removeEventListener('keydown', resume, true);
      window.removeEventListener('focus', resume);
      bridgeRef.current = null;
      bridge.dispose();
    };
  }, [hasPlaylistItem, bridgeDuration, gecko]);

  useEffect(() => {
    const bridge = bridgeRef.current;
    if (!playlistItemId || !bridge) return;
    if (!isPlaying) bridge.pause();
    else if (bridge.paused) void safeWrapAsync(bridge.play());
  }, [isPlaying, playlistItemId]);

  useEffect(() => {
    pauseRef.current = onPause;
    playRef.current = onPlay;
    skipRef.current = onSkip;
    previousRef.current = onPrevious;
  }, [onPause, onPlay, onSkip, onPrevious]);

  useEffect(() => {
    if (!('mediaSession' in navigator)) return;
    const session = navigator.mediaSession;
    if (!session.setPositionState) return;
    const updatePosition = () => {
      const state = usePlaybackStore.getState();
      let positionMs = 0;
      if (state.currentPlaylistItem?.id === playlistItemId) {
        positionMs = state.isPlaying
          ? state.positionMs +
            Math.max(0, Date.now() - state.clientReferenceTime)
          : state.positionMs;
      }
      const position = mediaSessionPosition(duration, positionMs);
      safeWrap(() => {
        if (position) {
          session.setPositionState(position);
          bridgeRef.current?.syncPosition(position.position ?? 0);
        } else {
          session.setPositionState();
        }
      });
    };
    updatePosition();
    // Media Session extrapolates elapsed time natively from playbackState +
    // playbackRate; only republish when the underlying timeline changes (seek,
    // resync, play/pause, or server update) instead of on every 1Hz clock tick.
    return usePlaybackStore.subscribe((state, previous) => {
      if (state.currentPlaylistItem?.id !== playlistItemId) return;
      if (
        state.positionMs !== previous.positionMs ||
        state.clientReferenceTime !== previous.clientReferenceTime ||
        state.resetVersion !== previous.resetVersion ||
        state.isPlaying !== previous.isPlaying
      ) {
        updatePosition();
      }
    });
  }, [playlistItemId, duration]);

  useEffect(
    () => () => {
      if (!('mediaSession' in navigator)) return;
      navigator.mediaSession.metadata = null;
      navigator.mediaSession.playbackState = 'none';
      safeWrap(() => navigator.mediaSession.setPositionState?.());
    },
    [],
  );

  useEffect(() => {
    if (!('mediaSession' in navigator)) {
      return;
    }

    navigator.mediaSession.playbackState = hasPlaylistItem
      ? isPlaying
        ? 'playing'
        : 'paused'
      : 'none';
  }, [hasPlaylistItem, isPlaying]);

  useEffect(() => {
    if (!('mediaSession' in navigator)) return;
    if (!hasPlaylistItem || !('MediaMetadata' in window)) {
      navigator.mediaSession.metadata = null;

      return;
    }

    const artwork = thumbnailUrl ? [{ src: thumbnailUrl }] : [];
    navigator.mediaSession.metadata = new MediaMetadata({
      album: 'Zoff',
      artist: publisher,
      artwork,
      title,
    });
  }, [hasPlaylistItem, title, publisher, thumbnailUrl]);

  const installActions = useCallback(() => {
    if (!('mediaSession' in navigator)) {
      return;
    }

    configureMediaSessionActions(
      (action, handler) => {
        safeWrap(() =>
          navigator.mediaSession.setActionHandler(action, handler),
        );
      },
      {
        play: canPlay
          ? () => {
              if (!isCallResume()) playRef.current();
            }
          : null,
        pause: canPlay ? () => pauseRef.current() : null,
        next: canSkip ? () => skipRef.current() : null,
        previous: hasPreviousAction ? () => previousRef.current?.() : null,
      },
    );
  }, [canPlay, canSkip, hasPreviousAction]);

  useEffect(() => {
    installActionsRef.current = installActions;
    installActions();
  }, [installActions]);

  useEffect(() => {
    if (!playlistItemId) return;
    installActionsRef.current();
  }, [playlistItemId]);

  useEffect(
    () => () => {
      if (!('mediaSession' in navigator)) return;
      for (const action of [
        'play',
        'pause',
        'nexttrack',
        'previoustrack',
      ] as const) {
        safeWrap(() => navigator.mediaSession.setActionHandler(action, null));
      }
    },
    [],
  );
}
