import {
  classNames,
  isBrowserDebugEnabled,
  isCallResume,
  type PlaylistItem,
  safeWrap,
  usePageVisibility,
  usePlaybackActivity,
  usePlaybackStore,
} from '@vibes/shared';
import {
  memo,
  type RefObject,
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'preact/compat';
import { ClickToPlayOverlay } from './ClickToPlayOverlay';
import {
  isPlaybackGestureUnlocked,
  markPlaybackGestureUnlocked,
  subscribeToPlaybackGestureUnlock,
} from './playbackGesture';
import { providerErrorCode } from './providerErrorCode';
import {
  claimProviderPlayback,
  registerProviderPlayback,
  silenceProviderPlayback,
} from './providerPlaybackCoordinator';
import { YouTubeErrorOverlay } from './YouTubeErrorOverlay';
import { YouTubeFrame } from './YouTubeFrame';
import type {
  YouTubeOptions,
  YouTubePlayer as YouTubePlayerRef,
  YouTubeReadyEvent,
  YouTubeStateEvent,
} from './youtube';

interface Props {
  allowUnmutedAutoplay?: boolean;
  isVisible?: boolean;
  onEnded?: () => void;
  fill?: boolean;
  onProviderError?: (playlistItemId: string, errorCode: string | null) => void;
  onNeedsUserGestureChange?: (needsGesture: boolean) => void;
  /** Let a host with a now-playing panel present the blocked playback action there. */
  playPromptRef?: RefObject<(() => void) | null>;
  /**
   * The host allows unmuted autoplay (desktop app): never show click-to-play,
   * keep retrying until playback starts.
   */
  autoplayOnly?: boolean;
  /** Whether the video itself (or its error) is on screen, as opposed to a loading state. */
  onVideoVisibleChange?: (visible: boolean) => void;
  appContext?: 'platform' | 'cast';
  preloadPlaylistItem?: PlaylistItem | null;
  onLocalPause?: () => void;
  onLocalPlay?: () => void;
  onLocalSeek?: (positionMs: number) => void;
  onLocalAlignmentChange?: (isAligned: boolean) => void;
  onLocalVolumeChange?: () => void;
  onPlaybackError?: (playlistItemId: string) => void;
  volume?: number;
}

interface PlayerSessionProps extends Props {
  onReload: () => void;
}

interface PlayerSize {
  height: number;
  width: number;
}

interface ObservedPlayback {
  videoId: string;
  observedAt: number;
  positionSeconds: number;
  state: number;
}

const VideoPlayerSession = ({
  allowUnmutedAutoplay = false,
  isVisible = true,
  onEnded,
  onReload,
  fill = false,
  onProviderError,
  onNeedsUserGestureChange,
  playPromptRef,
  autoplayOnly = false,
  onVideoVisibleChange,
  appContext = 'platform',
  preloadPlaylistItem = null,
  onLocalAlignmentChange,
  onLocalPause,
  onLocalPlay,
  onLocalSeek,
  onPlaybackError,
  volume = MAX_VOLUME,
}: PlayerSessionProps) => {
  const pageVisible = usePageVisibility();
  const currentPlaylistItem = usePlaybackStore(
    (state) => state.currentPlaylistItem,
  );
  const isPlaying = usePlaybackStore((state) => state.isPlaying);
  const resetVersion = usePlaybackStore((state) => state.resetVersion);
  const updatedAt = usePlaybackStore((state) => state.updatedAt);

  const playerRef = useRef<YouTubePlayerRef | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const lastLoadedVideoIdRef = useRef<string | null>(null);
  const pendingVideoIdRef = useRef<string | null>(null);
  const pauseAfterLoadVideoIdRef = useRef<string | null>(null);
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needsUserGesture, setNeedsUserGesture] = useState(false);
  const [slowStartupVideoId, setSlowStartupVideoId] = useState<string | null>(
    null,
  );

  const autoPlayRetryRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const autoPlayKickCountRef = useRef(0);
  const autoPlayKickLastAtRef = useRef(0);
  const autoPlayKickVideoIdRef = useRef<string | null>(null);
  const suppressLoadUntilRef = useRef(0);
  const expectedPlayingStateRef = useRef<boolean | null>(null);
  const lastSynchronizedUpdateRef = useRef<string | null>(null);
  const observedPlaybackRef = useRef<ObservedPlayback | null>(null);
  const lastReportedSeekAtRef = useRef(0);
  const reportedPlaybackErrorVideoIdRef = useRef<string | null>(null);
  const lastResetVersionRef = useRef(resetVersion);
  const desiredVolume = Math.min(MAX_VOLUME, Math.max(MIN_VOLUME, volume));
  const desiredVolumeRef = useRef(desiredVolume);
  useLayoutEffect(() => {
    desiredVolumeRef.current = desiredVolume;
  }, [desiredVolume]);
  const isYouTubeActive =
    isVisible &&
    currentPlaylistItem?.sourceType === 'youtube' &&
    !!currentPlaylistItem;
  const isYouTubeActiveRef = useRef(isYouTubeActive);
  useLayoutEffect(() => {
    isYouTubeActiveRef.current = isYouTubeActive;

    return () => {
      isYouTubeActiveRef.current = false;
    };
  }, [isYouTubeActive]);
  const shouldPlay =
    isYouTubeActive &&
    isPlaying &&
    (autoplayOnly || !(allowUnmutedAutoplay && needsUserGesture));
  const maxAutoplayRetries = autoplayOnly
    ? Number.POSITIVE_INFINITY
    : MAX_AUTOPLAY_RETRIES;
  const candidateVideoId =
    currentPlaylistItem?.sourceType === 'youtube'
      ? currentPlaylistItem.sourceId
      : preloadPlaylistItem?.sourceType === 'youtube'
        ? preloadPlaylistItem.sourceId
        : null;
  const [retainedVideoId, setRetainedVideoId] = useState(candidateVideoId);

  if (candidateVideoId && candidateVideoId !== retainedVideoId) {
    setRetainedVideoId(candidateVideoId);
  }

  const videoId = candidateVideoId ?? retainedVideoId;
  const [initialVideoId, setInitialVideoId] = useState(videoId);

  if (!initialVideoId && videoId) setInitialVideoId(videoId);

  const debugLastRef = useRef(0);
  const [hasUserStartedPlayback, setHasUserStartedPlayback] = useState(
    isPlaybackGestureUnlocked,
  );
  const canPlayAudio = hasUserStartedPlayback || allowUnmutedAutoplay;
  const [isMutedState, setIsMutedState] = useState(false);
  const [playerState, setPlayerState] = useState(YOUTUBE_STATE_UNSTARTED);
  const [hasPlayed, setHasPlayed] = useState(false);

  const loadVideo = useCallback(
    (
      player: YouTubePlayerRef,
      id: string,
      startSeconds: number,
      pauseAfterLoad: boolean,
    ) => {
      pauseAfterLoadVideoIdRef.current = pauseAfterLoad ? id : null;
      if (pauseAfterLoad) {
        player.mute();
        setIsMutedState(true);
      }
      expectedPlayingStateRef.current = !pauseAfterLoad;
      pendingVideoIdRef.current = id;
      player.loadVideoById(id, startSeconds);
      lastLoadedVideoIdRef.current = id;
    },
    [],
  );

  useEffect(() => {
    if (playerState === YOUTUBE_STATE_PLAYING) setHasPlayed(true);
  }, [playerState]);
  const [castPlayerSize, setCastPlayerSize] = useState<PlayerSize | null>(null);
  const origin =
    typeof window === 'undefined' ? undefined : window.location.origin;
  const isCastReceiver = appContext === 'cast';

  useEffect(() => {
    return registerProviderPlayback('youtube', () => {
      const [error] = safeWrap(() => {
        playerRef.current?.mute();
        playerRef.current?.pauseVideo();
      });

      if (!error) {
        setIsMutedState(true);
        setPlayerState(YOUTUBE_STATE_PAUSED);
      }
    });
  }, []);

  useEffect(() => {
    return subscribeToPlaybackGestureUnlock(() => {
      if (!isYouTubeActiveRef.current) return;

      const playbackState = usePlaybackStore.getState();
      safeWrap(() => {
        if (playbackState.currentPlaylistItem?.sourceType !== 'youtube') {
          const player = playerRef.current;

          if (!player) return;

          player.mute();
          setIsMutedState(true);
          player.playVideo();
          player.pauseVideo();
          setPlayerState(YOUTUBE_STATE_PAUSED);

          return;
        }

        claimProviderPlayback('youtube');
        const player = playerRef.current;

        if (!player || pauseAfterLoadVideoIdRef.current) return;

        setIsMutedState(
          applyPlayerVolume(player, desiredVolumeRef.current, true),
        );
      });
      setHasUserStartedPlayback(true);
      setNeedsUserGesture(false);
    });
  }, []);

  const debugLog = useCallback(
    (label: string, extra?: Record<string, unknown>) => {
      if (!isBrowserDebugEnabled()) return;

      const now = Date.now();
      const isUnmuteLog = label.startsWith('unmute-');

      if (!isUnmuteLog && now - debugLastRef.current < 250) return;

      if (!isUnmuteLog) {
        debugLastRef.current = now;
      }

      const visibility =
        typeof document === 'undefined' ? 'unknown' : document.visibilityState;
      const playerState = playerRef.current?.getPlayerState?.();
      const muted = playerRef.current?.isMuted?.();
      const payload = {
        videoId,
        resolvedVideoId: videoId,
        isPlaying,
        shouldPlay,
        isReady,
        visibility,
        playerState,
        muted,
        ...extra,
      };
      console.log('[VideoPlayer]', label, JSON.stringify(payload));
    },
    [videoId, isPlaying, shouldPlay, isReady],
  );

  useEffect(() => {
    setError(null);

    if (!playerRef.current) {
      setIsReady(false);
    }

    if (isYouTubeActive && !canPlayAudio && !isCastReceiver) {
      setNeedsUserGesture(true);
    }

    debugLog('song-change', { currentPlaylistItemId: currentPlaylistItem?.id });
  }, [
    currentPlaylistItem?.id,
    isYouTubeActive,
    canPlayAudio,
    isCastReceiver,
    debugLog,
  ]);

  useEffect(() => {
    debugLog('mount');

    return () => {
      debugLog('unmount');
    };
  }, [debugLog]);

  useEffect(() => {
    if (!currentPlaylistItem && !isPlaying) {
      lastLoadedVideoIdRef.current = null;
      pendingVideoIdRef.current = null;
    }
  }, [currentPlaylistItem, isPlaying]);

  useEffect(() => {
    if (!isYouTubeActive) {
      lastResetVersionRef.current = resetVersion;
    }
  }, [isYouTubeActive, resetVersion]);

  useEffect(() => {
    if (!isReady || !playerRef.current || !isYouTubeActive || !videoId) return;

    const player = playerRef.current;
    const shouldReset = lastResetVersionRef.current !== resetVersion;
    const shouldSynchronizePosition =
      lastSynchronizedUpdateRef.current !== updatedAt || shouldReset;
    const [err] = safeWrap(() => {
      if (shouldReset) {
        lastResetVersionRef.current = resetVersion;
        if (
          !pauseAfterLoadVideoIdRef.current &&
          player.getVideoData().video_id === videoId
        ) {
          claimProviderPlayback('youtube');
          setIsMutedState(
            applyPlayerVolume(player, desiredVolumeRef.current, true),
          );
        }
      }

      if (shouldSynchronizePosition) {
        const actualPositionMs = usePlaybackStore
          .getState()
          .getActualPositionMs();
        const targetTime = actualPositionMs / 1000;
        const loadedVideoID = player.getVideoData().video_id;

        if (loadedVideoID !== videoId) {
          if (isCastReceiver) {
            player.setVolume(desiredVolumeRef.current);
          }

          loadVideo(player, videoId, targetTime, !shouldPlay);
        } else if (
          Math.abs(player.getCurrentTime() - targetTime) >
          (shouldReset
            ? AUTHORITATIVE_SEEK_THRESHOLD_SECONDS
            : ALIGNED_POSITION_TOLERANCE_MS / 1000)
        ) {
          player.seekTo(targetTime, true);

          if (isCastReceiver && shouldPlay) {
            player.playVideo();
          }
        }

        lastSynchronizedUpdateRef.current = updatedAt;
        observedPlaybackRef.current = null;
      }

      const state = player.getPlayerState();

      if (shouldPlay) pauseAfterLoadVideoIdRef.current = null;

      if (shouldPlay && state !== YOUTUBE_STATE_PLAYING) {
        claimProviderPlayback('youtube');

        if (isCastReceiver) {
          player.mute();
          player.setVolume(desiredVolumeRef.current);
          setIsMutedState(true);
        } else if (canPlayAudio) {
          setIsMutedState(
            applyPlayerVolume(player, desiredVolumeRef.current, true),
          );
        }

        expectedPlayingStateRef.current = true;
        player.playVideo();
      }

      if (
        !shouldPlay &&
        !pauseAfterLoadVideoIdRef.current &&
        state === YOUTUBE_STATE_PLAYING
      ) {
        expectedPlayingStateRef.current = false;
        player.pauseVideo();
      }
    });

    if (err && isBrowserDebugEnabled()) {
      debugLog('sync-playback-error', { error: err.message });
    }
  }, [
    loadVideo,
    debugLog,
    isCastReceiver,
    isReady,
    isYouTubeActive,
    canPlayAudio,
    resetVersion,
    shouldPlay,
    updatedAt,
    videoId,
  ]);

  useEffect(() => {
    if (
      !pageVisible ||
      !isReady ||
      !isYouTubeActive ||
      error ||
      (!onLocalAlignmentChange && !onLocalSeek)
    ) {
      observedPlaybackRef.current = null;
      return;
    }

    const interval = setInterval(() => {
      const player = playerRef.current;

      if (!player) return;

      const [err] = safeWrap(() => {
        const now = Date.now();
        const positionSeconds = player.getCurrentTime();
        const nextPosAttr = String(Math.round(positionSeconds * 1000));
        if (
          containerRef.current?.getAttribute('data-provider-position-ms') !==
          nextPosAttr
        ) {
          containerRef.current?.setAttribute(
            'data-provider-position-ms',
            nextPosAttr,
          );
        }
        const state = player.getPlayerState();
        const loadedVideoID = player.getVideoData().video_id;
        const playbackStore = usePlaybackStore.getState();
        if (
          pendingVideoIdRef.current ||
          loadedVideoID !== playbackStore.currentPlaylistItem?.sourceId ||
          (state !== YOUTUBE_STATE_PLAYING && state !== YOUTUBE_STATE_PAUSED)
        ) {
          observedPlaybackRef.current = null;
          return;
        }
        const previous = observedPlaybackRef.current;
        observedPlaybackRef.current = {
          videoId: loadedVideoID,
          observedAt: now,
          positionSeconds,
          state,
        };

        if (!previous || previous.videoId !== loadedVideoID || !canPlayAudio) {
          return;
        }

        const authoritativePlayback = playbackStore.authoritativePlayback;

        const authoritativePositionMs =
          playbackStore.getAuthoritativePositionMs();
        const isLocallyPlaying = state === YOUTUBE_STATE_PLAYING;
        const isAligned =
          loadedVideoID ===
            authoritativePlayback.currentPlaylistItem?.sourceId &&
          isLocallyPlaying === authoritativePlayback.isPlaying &&
          Math.abs(positionSeconds * 1000 - authoritativePositionMs) <=
            ALIGNED_POSITION_TOLERANCE_MS;
        onLocalAlignmentChange?.(isAligned);

        const elapsedSeconds =
          previous.state === YOUTUBE_STATE_PLAYING
            ? (now - previous.observedAt) / 1000
            : 0;
        const expectedPosition = previous.positionSeconds + elapsedSeconds;
        const seekDistance = Math.abs(positionSeconds - expectedPosition);

        if (
          seekDistance < LOCAL_SEEK_THRESHOLD_SECONDS ||
          now - lastReportedSeekAtRef.current < LOCAL_SEEK_DEBOUNCE_MS
        ) {
          return;
        }

        lastReportedSeekAtRef.current = now;
        onLocalSeek?.(Math.round(positionSeconds * 1000));
      });

      if (err && isBrowserDebugEnabled()) {
        debugLog('local-seek-detection-error', { error: err.message });
      }
    }, LOCAL_SEEK_SAMPLE_MS);

    return () => clearInterval(interval);
  }, [
    debugLog,
    error,
    pageVisible,
    isReady,
    isYouTubeActive,
    onLocalAlignmentChange,
    onLocalSeek,
    canPlayAudio,
  ]);

  useEffect(() => {
    if (!isReady || !isYouTubeActive || isCastReceiver) return;

    const [error] = safeWrap(() => {
      const player = playerRef.current;

      if (!player || pauseAfterLoadVideoIdRef.current) return;

      setIsMutedState(applyPlayerVolume(player, desiredVolume, canPlayAudio));
      observedPlaybackRef.current = null;
    });

    if (error && isBrowserDebugEnabled()) {
      debugLog('volume-change-error', { error: error.message });
    }
  }, [
    debugLog,
    desiredVolume,
    canPlayAudio,
    isCastReceiver,
    isReady,
    isYouTubeActive,
  ]);

  useEffect(() => {
    if (isYouTubeActive || !playerRef.current) return;

    silenceProviderPlayback('youtube');
  }, [isYouTubeActive]);

  useEffect(() => {
    if (!isReady || !isYouTubeActive || isCastReceiver || canPlayAudio) {
      return;
    }

    const enforceMutedPlayback = () => {
      const [err] = safeWrap(() => {
        playerRef.current?.mute();
        setIsMutedState(true);
      });

      if (err && isBrowserDebugEnabled()) {
        debugLog('mute-enforcement-error', { error: err.message });
      }
    };

    enforceMutedPlayback();
    const interval = setInterval(
      enforceMutedPlayback,
      MUTE_ENFORCEMENT_INTERVAL_MS,
    );

    return () => clearInterval(interval);
  }, [debugLog, canPlayAudio, isCastReceiver, isReady, isYouTubeActive]);

  useEffect(() => {
    if (!isCastReceiver || !isReady || !isYouTubeActive || !shouldPlay) {
      return;
    }

    const enforcePlayingVolume = () => {
      const player = playerRef.current;

      if (!player || player.getPlayerState() !== YOUTUBE_STATE_PLAYING) return;

      const [err] = safeWrap(() => {
        claimProviderPlayback('youtube');
        setIsMutedState(
          applyPlayerVolume(player, desiredVolumeRef.current, true),
        );
      });

      if (err && isBrowserDebugEnabled()) {
        debugLog('cast-playing-volume-error', { error: err.message });
      }
    };

    enforcePlayingVolume();
    const interval = setInterval(
      enforcePlayingVolume,
      MUTE_ENFORCEMENT_INTERVAL_MS,
    );

    return () => clearInterval(interval);
  }, [debugLog, isCastReceiver, isReady, isYouTubeActive, shouldPlay]);

  const kickAutoplay = useCallback(
    (reason: 'state' | 'hidden' | 'retry') => {
      if (!videoId || !shouldPlay) return;

      const player = playerRef.current;

      if (!player) return;

      if (autoPlayKickVideoIdRef.current !== videoId) {
        autoPlayKickVideoIdRef.current = videoId;
        autoPlayKickCountRef.current = 0;
      }

      const now = Date.now();

      if (now - autoPlayKickLastAtRef.current < AUTOPLAY_KICK_COOLDOWN_MS) {
        return;
      }

      if (autoPlayKickCountRef.current >= maxAutoplayRetries) {
        return;
      }

      autoPlayKickLastAtRef.current = now;
      autoPlayKickCountRef.current += 1;

      const [err] = safeWrap(() => {
        claimProviderPlayback('youtube');

        if (isCastReceiver) {
          player.mute();
          player.setVolume(desiredVolumeRef.current);
          setIsMutedState(true);
        } else if (allowUnmutedAutoplay || isPlaybackGestureUnlocked()) {
          setIsMutedState(
            applyPlayerVolume(player, desiredVolumeRef.current, true),
          );
        }

        const actualPositionMs = usePlaybackStore
          .getState()
          .getActualPositionMs();
        const startSeconds = actualPositionMs > 0 ? actualPositionMs / 1000 : 0;
        const shouldSuppressLoad = now < suppressLoadUntilRef.current;
        const alreadyLoaded = lastLoadedVideoIdRef.current === videoId;

        if (
          !shouldSuppressLoad &&
          !alreadyLoaded &&
          (reason !== 'state' || player.getPlayerState() !== 1)
        ) {
          pendingVideoIdRef.current = videoId;
          player.loadVideoById(videoId, startSeconds);
          lastLoadedVideoIdRef.current = videoId;
        }

        player.playVideo();
        debugLog('kick', { reason, attempts: autoPlayKickCountRef.current });
      });

      if (err && isBrowserDebugEnabled()) {
        debugLog('kick-error', { reason, error: err.message });
      }
    },
    [
      allowUnmutedAutoplay,
      isCastReceiver,
      videoId,
      shouldPlay,
      debugLog,
      maxAutoplayRetries,
    ],
  );

  // A desktop player can retry indefinitely, but there is nothing to
  // drive before the SDK is ready or after a terminal provider error.
  const canRetryAutoplay = shouldPlay && (!autoplayOnly || (isReady && !error));
  useEffect(() => {
    if (!videoId || !canRetryAutoplay) {
      if (autoPlayRetryRef.current) {
        clearInterval(autoPlayRetryRef.current);
        autoPlayRetryRef.current = null;
      }

      autoPlayKickCountRef.current = 0;
      autoPlayKickVideoIdRef.current = null;

      return;
    }

    let attempts = 0;
    const attemptPlay = () => {
      const player = playerRef.current;

      if (!player) return;

      const [err] = safeWrap(() => {
        const state = player.getPlayerState();

        if (state === 1) {
          if (autoPlayRetryRef.current) {
            clearInterval(autoPlayRetryRef.current);
            autoPlayRetryRef.current = null;
          }

          return;
        }

        if (state === 3) {
          return;
        }

        if (state === 2) {
          player.playVideo();

          return;
        }

        kickAutoplay('retry');
      });

      if (err && isBrowserDebugEnabled()) {
        debugLog('autoplay-retry-error', { error: err.message });
      }
    };

    attemptPlay();

    autoPlayRetryRef.current = setInterval(() => {
      attempts += 1;
      attemptPlay();

      if (attempts >= maxAutoplayRetries) {
        if (autoPlayRetryRef.current) {
          clearInterval(autoPlayRetryRef.current);
          autoPlayRetryRef.current = null;
        }
      }
    }, AUTOPLAY_RETRY_MS);

    return () => {
      if (autoPlayRetryRef.current) {
        clearInterval(autoPlayRetryRef.current);
        autoPlayRetryRef.current = null;
      }
    };
  }, [videoId, canRetryAutoplay, kickAutoplay, debugLog, maxAutoplayRetries]);

  useEffect(() => {
    // The unbounded desktop retry already covers background starts.
    if (isCastReceiver || autoplayOnly) return;

    if (!videoId || !shouldPlay) return;

    if (typeof document === 'undefined') return;

    if (document.visibilityState !== 'hidden') return;

    let attempts = 0;
    const kickInterval = setInterval(() => {
      attempts += 1;
      const [err] = safeWrap(() => {
        const state = playerRef.current?.getPlayerState();

        if (state === 1 || state === 3) {
          clearInterval(kickInterval);

          return;
        }

        kickAutoplay('hidden');
      });

      if (err && isBrowserDebugEnabled()) {
        debugLog('autoplay-hidden-error', { error: err.message });
      }

      if (attempts >= maxAutoplayRetries) {
        clearInterval(kickInterval);
      }
    }, AUTOPLAY_RETRY_MS);

    return () => clearInterval(kickInterval);
  }, [
    videoId,
    shouldPlay,
    kickAutoplay,
    autoplayOnly,
    isCastReceiver,
    debugLog,
    maxAutoplayRetries,
  ]);

  const forceAutoplay = useCallback(
    (label: string) => {
      const playbackState = usePlaybackStore.getState();

      if (
        !isCastReceiver ||
        !isYouTubeActive ||
        !shouldPlay ||
        playbackState.currentPlaylistItem?.sourceType !== 'youtube' ||
        !playbackState.isPlaying
      ) {
        return;
      }

      const player = playerRef.current;

      if (!player) return;

      const [prepareErr] = safeWrap(() => {
        claimProviderPlayback('youtube');

        if (player.getPlayerState() === YOUTUBE_STATE_PLAYING) {
          setIsMutedState(
            applyPlayerVolume(player, desiredVolumeRef.current, true),
          );

          return;
        }

        player.mute();
        player.setVolume(desiredVolumeRef.current);
        setIsMutedState(true);
        player.playVideo();
      });

      if (prepareErr && isBrowserDebugEnabled()) {
        debugLog('force-autoplay-prepare-error', {
          error: prepareErr.message,
        });
      }

      setNeedsUserGesture(false);
      debugLog('force-autoplay', { label });
    },
    [debugLog, isCastReceiver, isYouTubeActive, shouldPlay],
  );

  const handleReady = useCallback(
    (event: YouTubeReadyEvent) => {
      playerRef.current = event.target;
      setIsReady(true);
      setError(null);
      debugLog('ready');

      const playbackState = usePlaybackStore.getState();
      const loadedVideoId = event.target.getVideoData().video_id;

      if (loadedVideoId) {
        lastLoadedVideoIdRef.current = loadedVideoId;
      }

      if (
        !isYouTubeActiveRef.current ||
        playbackState.currentPlaylistItem?.sourceType !== 'youtube'
      ) {
        expectedPlayingStateRef.current = false;
        silenceProviderPlayback('youtube');

        return;
      }

      const actualPositionMs = playbackState.getActualPositionMs();

      if (actualPositionMs > 0) {
        const targetTime = actualPositionMs / 1000;
        if (
          !playbackState.isPlaying &&
          event.target.getPlayerState() !== YOUTUBE_STATE_PAUSED
        ) {
          pauseAfterLoadVideoIdRef.current =
            playbackState.currentPlaylistItem.sourceId;
          event.target.mute();
          setIsMutedState(true);
        }
        event.target.seekTo(targetTime, true);
      }

      const activePlaylistItem =
        usePlaybackStore.getState().currentPlaylistItem;

      if (activePlaylistItem?.sourceType === 'youtube') {
        lastLoadedVideoIdRef.current = activePlaylistItem.sourceId;

        if (
          event.target.getVideoData().video_id === activePlaylistItem.sourceId
        ) {
          pendingVideoIdRef.current = null;
        }
      }

      if (isCastReceiver) {
        event.target.mute();
        event.target.setVolume(desiredVolumeRef.current);
        setIsMutedState(true);
        forceAutoplay('ready');

        return;
      }

      if (usePlaybackStore.getState().isPlaying) {
        const [err] = safeWrap(() => {
          claimProviderPlayback('youtube');

          if (!canPlayAudio) {
            event.target.mute();
            setIsMutedState(true);
          } else {
            setIsMutedState(
              applyPlayerVolume(event.target, desiredVolumeRef.current, true),
            );
          }

          event.target.playVideo();
        });

        if (err && isBrowserDebugEnabled()) {
          debugLog('ready-autoplay-error', { error: err.message });
        }
      }
    },
    [debugLog, forceAutoplay, canPlayAudio, isCastReceiver],
  );

  const handleStateChange = useCallback(
    (event: YouTubeStateEvent) => {
      const state = event.data;
      setPlayerState(state);
      debugLog('state', { state });

      const playbackState = usePlaybackStore.getState();

      if (
        (state === YOUTUBE_STATE_PLAYING ||
          state === YOUTUBE_STATE_BUFFERING) &&
        (!isYouTubeActiveRef.current ||
          playbackState.currentPlaylistItem?.sourceType !== 'youtube')
      ) {
        expectedPlayingStateRef.current = false;
        silenceProviderPlayback('youtube');

        return;
      }

      if (state === YOUTUBE_STATE_PLAYING) {
        setError(null);
        if (playbackState.currentPlaylistItem)
          onProviderError?.(playbackState.currentPlaylistItem.id, null);
        const player = playerRef.current;
        if (
          player &&
          pendingVideoIdRef.current === player.getVideoData().video_id &&
          pendingVideoIdRef.current ===
            playbackState.currentPlaylistItem?.sourceId
        ) {
          // Loading a new video is asynchronous. Buffering can report the new
          // ID before its start offset has been applied; acknowledge the handoff
          // only once playback starts, and reconcile against the live clock.
          const targetTime =
            usePlaybackStore.getState().getActualPositionMs() / 1000;
          const [seekError] = safeWrap(() => {
            if (
              Math.abs(player.getCurrentTime() - targetTime) >
              AUTHORITATIVE_SEEK_THRESHOLD_SECONDS
            ) {
              player.seekTo(targetTime, true);
            }
          });
          if (seekError) {
            debugLog('start-position-error', { error: seekError.message });
            return;
          }
          pendingVideoIdRef.current = null;
          observedPlaybackRef.current = null;
        }
        setSlowStartupVideoId(null);
      }

      const pausedLoad = pauseAfterLoadVideoIdRef.current;
      if (pausedLoad && !playbackState.isPlaying) {
        const player = playerRef.current;
        if (
          !player ||
          !isYouTubeActiveRef.current ||
          pausedLoad !== playbackState.currentPlaylistItem?.sourceId ||
          pausedLoad !== player.getVideoData().video_id
        )
          return;

        if (state === YOUTUBE_STATE_PLAYING) {
          player.pauseVideo();
          return;
        }
        if (
          state === YOUTUBE_STATE_PAUSED &&
          !pendingVideoIdRef.current &&
          player.getPlayerState() === YOUTUBE_STATE_PAUSED
        ) {
          pauseAfterLoadVideoIdRef.current = null;
          expectedPlayingStateRef.current = null;
          setIsMutedState(
            applyPlayerVolume(
              player,
              desiredVolumeRef.current,
              isCastReceiver || canPlayAudio,
            ),
          );
        }
        return;
      }

      if (state === YOUTUBE_STATE_PLAYING) {
        claimProviderPlayback('youtube');

        if (
          playbackState.currentPlaylistItem?.sourceType === 'youtube' &&
          (isCastReceiver ||
            allowUnmutedAutoplay ||
            isPlaybackGestureUnlocked())
        ) {
          const [unmuteError] = safeWrap(() => {
            const player = playerRef.current;

            if (!player) return;

            setIsMutedState(
              applyPlayerVolume(player, desiredVolumeRef.current, true),
            );
          });

          if (unmuteError && isBrowserDebugEnabled()) {
            debugLog('playing-volume-error', { error: unmuteError.message });
          }
        }
      }

      if (state === 1 || state === 3) {
        if (autoPlayRetryRef.current) {
          clearInterval(autoPlayRetryRef.current);
          autoPlayRetryRef.current = null;
        }

        setIsReady(true);
        let muted = playerRef.current?.isMuted?.() ?? false;

        if (isCastReceiver && state === YOUTUBE_STATE_PLAYING && muted) {
          const [unmuteErr] = safeWrap(() => {
            claimProviderPlayback('youtube');
            const player = playerRef.current;

            if (!player) return;

            setIsMutedState(
              applyPlayerVolume(player, desiredVolumeRef.current, true),
            );
          });

          if (unmuteErr && isBrowserDebugEnabled()) {
            debugLog('cast-unmute-error', { error: unmuteErr.message });
          }

          muted = playerRef.current?.isMuted?.() ?? false;
        }

        if (!isCastReceiver && !canPlayAudio && !muted) {
          playerRef.current?.mute();
          muted = true;
        }

        const resolvedMuted = isCastReceiver
          ? (playerRef.current?.isMuted?.() ?? false)
          : muted;
        setIsMutedState(resolvedMuted);

        if (!resolvedMuted) {
          setNeedsUserGesture(false);
        } else {
          setNeedsUserGesture(
            !isCastReceiver && desiredVolumeRef.current > MIN_VOLUME,
          );
        }

        const expectedPlayingState = expectedPlayingStateRef.current;

        if (state === YOUTUBE_STATE_PLAYING && expectedPlayingState === true) {
          expectedPlayingStateRef.current = null;

          return;
        }

        if (
          state === YOUTUBE_STATE_PLAYING &&
          expectedPlayingState === false &&
          pauseAfterLoadVideoIdRef.current === videoId
        ) {
          return;
        }

        if (state === YOUTUBE_STATE_PLAYING && expectedPlayingState !== null) {
          expectedPlayingStateRef.current = null;
        }

        if (
          state === YOUTUBE_STATE_PLAYING &&
          !usePlaybackStore.getState().isPlaying
        ) {
          if (!isVisible && !isCastReceiver) return;

          // A headset or call app resuming after a call can reach the embed
          // directly. Nobody pressed play in it from another app.
          if (!isCastReceiver && isCallResume() && !document.hasFocus()) {
            expectedPlayingStateRef.current = false;
            playerRef.current?.pauseVideo();

            return;
          }

          onLocalPlay?.();
        }

        return;
      }

      if (state === 5 || state === -1) {
        kickAutoplay('state');
      } else if (
        state === YOUTUBE_STATE_PAUSED &&
        isCastReceiver &&
        shouldPlay
      ) {
        const [err] = safeWrap(() => {
          claimProviderPlayback('youtube');
          playerRef.current?.mute();
          playerRef.current?.setVolume(desiredVolumeRef.current);
          setIsMutedState(true);
          playerRef.current?.playVideo();
        });

        if (err && isBrowserDebugEnabled()) {
          debugLog('state-autoplay-error', { error: err.message });
        }
      } else if (
        state === YOUTUBE_STATE_PAUSED &&
        expectedPlayingStateRef.current === false
      ) {
        expectedPlayingStateRef.current = null;
      } else if (state === YOUTUBE_STATE_PAUSED) {
        // A muted desktop player can emit PAUSED at zero during loadVideoById,
        // before the incoming track reaches its start offset. Treating it as
        // user input pauses the room and prevents a minimized player starting.
        if (
          autoplayOnly &&
          pendingVideoIdRef.current &&
          pendingVideoIdRef.current ===
            playbackState.currentPlaylistItem?.sourceId
        ) {
          return;
        }
        expectedPlayingStateRef.current = null;

        if (!isVisible && !isCastReceiver) return;

        if (!usePlaybackStore.getState().isPlaying) {
          return;
        }

        onLocalPause?.();
      }
    },
    [
      debugLog,
      allowUnmutedAutoplay,
      autoplayOnly,
      canPlayAudio,
      isCastReceiver,
      isVisible,
      kickAutoplay,
      onLocalPause,
      onLocalPlay,
      onProviderError,
      shouldPlay,
      videoId,
    ],
  );

  const handleEnd = useCallback(() => {
    if (!isVisible && !isCastReceiver) return;

    onEnded?.();
  }, [isCastReceiver, isVisible, onEnded]);

  useEffect(() => {
    const player = playerRef.current;

    if (!allowUnmutedAutoplay || !isReady || !isYouTubeActive || !player)
      return;

    const handleAutoplayBlocked = () => setNeedsUserGesture(true);
    safeWrap(() =>
      player.addEventListener('onAutoplayBlocked', handleAutoplayBlocked),
    );

    return () => {
      safeWrap(() =>
        player.removeEventListener('onAutoplayBlocked', handleAutoplayBlocked),
      );
    };
  }, [allowUnmutedAutoplay, isReady, isYouTubeActive]);

  useEffect(() => {
    if (
      !allowUnmutedAutoplay ||
      !isReady ||
      !shouldPlay ||
      playerState === YOUTUBE_STATE_PLAYING ||
      playerState === YOUTUBE_STATE_BUFFERING
    )
      return;

    const timeout = setTimeout(() => {
      const player = playerRef.current;

      if (!player) return;

      const state = player.getPlayerState();

      if (state === YOUTUBE_STATE_PLAYING || state === YOUTUBE_STATE_BUFFERING)
        return;

      setSlowStartupVideoId(videoId);
    }, AUTOPLAY_CONFIRMATION_MS);

    return () => clearTimeout(timeout);
  }, [allowUnmutedAutoplay, isReady, shouldPlay, playerState, videoId]);

  const handleError = useCallback(
    (event: unknown) => {
      // Provider errors (unavailable or non-embeddable videos) are content states shown in the UI.
      console.warn('[VideoPlayer] Player error:', playerErrorDetail(event));
      const code = providerErrorCode(event, 'youtube_error');
      setError(code);
      if (isYouTubeActive && currentPlaylistItem) {
        onProviderError?.(currentPlaylistItem.id, code);
      }

      if (
        !isCastReceiver ||
        !isVisible ||
        !currentPlaylistItem ||
        reportedPlaybackErrorVideoIdRef.current === currentPlaylistItem.sourceId
      ) {
        return;
      }

      reportedPlaybackErrorVideoIdRef.current = currentPlaylistItem.sourceId;
      onPlaybackError?.(currentPlaylistItem.id);
    },
    [
      currentPlaylistItem,
      isCastReceiver,
      isVisible,
      isYouTubeActive,
      onPlaybackError,
      onProviderError,
    ],
  );

  const resolvedVideoId = videoId;
  const youtubeVideoIdProp = initialVideoId ?? resolvedVideoId;

  useEffect(() => {
    if (!isCastReceiver || !fill || !resolvedVideoId) {
      setCastPlayerSize(null);

      return;
    }

    const container = containerRef.current;

    if (!container) return;

    const updatePlayerSize = () => {
      const bounds = container.getBoundingClientRect();
      const nextSize = {
        height: Math.max(1, Math.round(bounds.height)),
        width: Math.max(1, Math.round(bounds.width)),
      };

      setCastPlayerSize((currentSize) => {
        if (
          currentSize?.height === nextSize.height &&
          currentSize.width === nextSize.width
        ) {
          return currentSize;
        }

        return nextSize;
      });

      const [err] = safeWrap(() => {
        playerRef.current?.setSize(nextSize.width, nextSize.height);
      });

      if (err && isBrowserDebugEnabled()) {
        debugLog('resize-error', { error: err.message, ...nextSize });
      }
    };

    updatePlayerSize();

    const resizeObserver = new ResizeObserver(updatePlayerSize);
    resizeObserver.observe(container);

    return () => resizeObserver.disconnect();
  }, [debugLog, fill, isCastReceiver, resolvedVideoId]);

  useEffect(() => {
    if (!videoId) return;

    const player = playerRef.current;

    if (!player) return;

    if (lastLoadedVideoIdRef.current === videoId) return;

    const playbackState = usePlaybackStore.getState();
    const isActiveYouTube =
      playbackState.currentPlaylistItem?.sourceType === 'youtube';
    const actualPositionMs = playbackState.getActualPositionMs();
    const startSeconds = actualPositionMs > 0 ? actualPositionMs / 1000 : 0;
    const shouldPauseAfterLoad = !isActiveYouTube || !playbackState.isPlaying;
    const [err] = safeWrap(() => {
      if (isCastReceiver && isActiveYouTube) {
        player.setVolume(desiredVolumeRef.current);
      }

      observedPlaybackRef.current = null;
      loadVideo(player, videoId, startSeconds, shouldPauseAfterLoad);
      debugLog('load-video', { shouldPauseAfterLoad, startSeconds });
    });

    if (err && isBrowserDebugEnabled()) {
      debugLog('load-video-error', { error: err.message });
    }

    if (isCastReceiver && isActiveYouTube) {
      forceAutoplay('load-video');
    }
  }, [videoId, debugLog, forceAutoplay, isCastReceiver, loadVideo]);

  // All hooks must be called unconditionally, so define these before early return
  const opts: YouTubeOptions = useMemo(
    () => ({
      host: isCastReceiver
        ? 'https://www.youtube.com'
        : 'https://www.youtube-nocookie.com',
      height: castPlayerSize?.height ?? '100%',
      width: castPlayerSize?.width ?? '100%',
      playerVars: {
        autoplay: isCastReceiver && isPlaying ? 1 : 0,
        controls: isCastReceiver ? 0 : 1,
        disablekb: isCastReceiver ? 1 : 0,
        enablejsapi: 1,
        fs: isCastReceiver ? 0 : 1,
        modestbranding: 1,
        rel: 0,
        playsinline: 1,
        origin,
      },
    }),
    [castPlayerSize, isCastReceiver, isPlaying, origin],
  );

  const showClickToPlay =
    !autoplayOnly &&
    isYouTubeActive &&
    !isCastReceiver &&
    (!canPlayAudio ||
      needsUserGesture ||
      (slowStartupVideoId === videoId &&
        playerState !== YOUTUBE_STATE_PLAYING) ||
      (shouldPlay &&
        playerState === YOUTUBE_STATE_PLAYING &&
        isMutedState &&
        desiredVolume > MIN_VOLUME)) &&
    !error;

  // YouTube's embed lays itself out after it reports ready; keep it unpainted until it is playing, under
  // the click-to-play overlay, or meant to stay paused, so the embed's own shifts never count as ours.
  const youtubeHidden =
    !isReady ||
    showClickToPlay ||
    (shouldPlay && !hasPlayed && playerState !== YOUTUBE_STATE_PLAYING);

  const handleUserGesturePlay = useCallback(() => {
    const player = playerRef.current;

    if (!player) return;

    setHasUserStartedPlayback(true);
    setNeedsUserGesture(false);
    markPlaybackGestureUnlocked();
    const [err] = safeWrap(() => {
      claimProviderPlayback('youtube');
      setIsMutedState(
        applyPlayerVolume(player, desiredVolumeRef.current, true),
      );
      suppressLoadUntilRef.current = Date.now() + 2000;

      if (videoId) {
        lastLoadedVideoIdRef.current = videoId;
      }

      onLocalPlay?.();
      const playbackState = usePlaybackStore.getState();
      const actualPositionMs = playbackState.getActualPositionMs();
      player.seekTo(actualPositionMs / 1000, true);
      observedPlaybackRef.current = null;
      player.playVideo();
      debugLog('user-gesture-play');
    });

    if (err && isBrowserDebugEnabled()) {
      debugLog('user-gesture-error', { error: err.message });
    }
  }, [debugLog, onLocalPlay, videoId]);

  useEffect(() => {
    if (!isYouTubeActive) return;

    onNeedsUserGestureChange?.(showClickToPlay);
  }, [isYouTubeActive, showClickToPlay, onNeedsUserGestureChange]);

  useImperativeHandle(
    showClickToPlay ? (playPromptRef ?? null) : null,
    () => handleUserGesturePlay,
    [handleUserGesturePlay],
  );

  const isVideoVisible = isYouTubeActive && (!youtubeHidden || !!error);

  usePlaybackActivity(
    shouldPlay &&
      isReady &&
      !error &&
      !showClickToPlay &&
      playerState === YOUTUBE_STATE_PLAYING,
  );

  useEffect(() => {
    onVideoVisibleChange?.(isVideoVisible);
  }, [isVideoVisible, onVideoVisibleChange]);

  const containerClass = fill
    ? 'relative flex h-full min-h-video-min min-w-video-min w-full flex-col overflow-hidden bg-black'
    : 'relative flex h-full min-h-player-min w-full flex-col overflow-hidden bg-black';

  // Early return after all hooks have been called
  if (!resolvedVideoId) {
    return null;
  }

  // Main render logic always includes the container and CRT layers
  return (
    <div
      ref={containerRef}
      data-provider-muted={isMutedState ? 'true' : 'false'}
      data-provider-playing={
        playerState === YOUTUBE_STATE_PLAYING ? 'true' : 'false'
      }
      data-provider="youtube"
      aria-hidden={!isVisible}
      inert={!isVisible}
      className={classNames(
        containerClass,
        !isVisible && 'pointer-events-none opacity-0',
      )}
    >
      <div className="min-h-video-min min-w-video-min relative flex-1 bg-black">
        {youtubeVideoIdProp && (!isCastReceiver || castPlayerSize) && (
          <YouTubeFrame
            videoId={youtubeVideoIdProp}
            opts={opts}
            onReady={handleReady}
            onStateChange={handleStateChange}
            onEnd={handleEnd}
            onError={handleError}
            className={classNames(
              'absolute inset-0 flex items-center justify-center [&_iframe]:min-h-video-min [&_iframe]:min-w-video-min [&_iframe]:max-h-full [&_iframe]:w-full',
              (youtubeHidden || !!error) && 'clip-hidden invisible',
              fill &&
                'h-full min-h-0 w-full [&_iframe]:h-full [&_iframe]:max-w-full',
              !fill &&
                'min-h-video-min [&_iframe]:aspect-video [&_iframe]:max-w-full',
            )}
          />
        )}
      </div>

      {showClickToPlay && !playPromptRef && (
        <ClickToPlayOverlay onClick={handleUserGesturePlay} />
      )}

      {error && (
        <YouTubeErrorOverlay
          key={videoId}
          onReload={onReload}
          code={error}
          videoId={resolvedVideoId}
        />
      )}

      {youtubeHidden && !error && !showClickToPlay && !onVideoVisibleChange && (
        <div
          className="pointer-events-none absolute inset-0 flex items-center justify-center gap-3 px-4 py-3"
          role="status"
        >
          <div
            aria-hidden="true"
            className="h-4 w-4 rounded-full border-2 border-red-500/30 border-t-red-500 motion-safe:animate-spin"
          />
          <p className="text-2xs font-mono tracking-widest text-white/70 uppercase">
            Loading player...
          </p>
        </div>
      )}
    </div>
  );
};

function VideoPlayerComponent({ onProviderError, ...props }: Props) {
  const [attempt, setAttempt] = useState(0);
  const reloadPlayer = useCallback(() => {
    const item = usePlaybackStore.getState().currentPlaylistItem;
    if (item?.sourceType === 'youtube') onProviderError?.(item.id, null);
    // Remount only the local player session: YouTubeFrame destroys its SDK
    // instance and iframe, and the new session reads the live playback store.
    setAttempt((value) => value + 1);
  }, [onProviderError]);

  return (
    <VideoPlayerSession
      {...props}
      {...(onProviderError && { onProviderError })}
      key={attempt}
      onReload={reloadPlayer}
    />
  );
}

export const VideoPlayer = memo(VideoPlayerComponent);

const AUTHORITATIVE_SEEK_THRESHOLD_SECONDS = 1;

const ALIGNED_POSITION_TOLERANCE_MS = 2000;

const AUTOPLAY_KICK_COOLDOWN_MS = 800;

const AUTOPLAY_RETRY_MS = 500;

const AUTOPLAY_CONFIRMATION_MS = 5000;

const LOCAL_SEEK_DEBOUNCE_MS = 1000;

const LOCAL_SEEK_SAMPLE_MS = 500;

const LOCAL_SEEK_THRESHOLD_SECONDS = 2;

const MUTE_ENFORCEMENT_INTERVAL_MS = 500;

const MAX_AUTOPLAY_RETRIES = 12;

const MAX_VOLUME = 100;

const MIN_VOLUME = 0;

function applyPlayerVolume(
  player: YouTubePlayerRef,
  volume: number,
  allowAudio: boolean,
): boolean {
  player.setVolume(volume);
  const shouldMute = !allowAudio || volume === MIN_VOLUME;

  if (shouldMute) {
    player.mute();

    return true;
  }

  player.unMute();

  return false;
}

const YOUTUBE_STATE_PAUSED = 2;

const YOUTUBE_STATE_PLAYING = 1;

const YOUTUBE_STATE_BUFFERING = 3;

const YOUTUBE_STATE_UNSTARTED = -1;

function playerErrorDetail(event: unknown): unknown {
  if (typeof event === 'object' && event !== null && 'data' in event) {
    return { code: event.data };
  }

  return event;
}
