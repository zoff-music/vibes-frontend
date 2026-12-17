import { Link, useFetcher } from '@kasperrt/smolter/preact';
import {
  type PlaybackStateV2,
  type PlaylistItem,
  type Providers,
  type RoomV2,
} from '@vibes/models';
import {
  browserDebugLog,
  classNames,
  restrictionLabel,
  safeWrapAsync,
  showToast,
  useMediaSession,
  usePlaybackStore,
  useQueueStore,
  useRestrictionClock,
  useRoomStore,
} from '@vibes/shared';
import {
  markPlaybackGestureUnlocked,
  PlayerControls,
  PlayerLoading,
} from '@vibes/ui/web';
import React, {
  type ComponentType,
  type RefObject,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'preact/compat';
import type { DesktopTransportBar } from '../../../components/desktop/DesktopTransportBar';
import type { FloatingPlayerBar } from '../../../components/desktop/FloatingPlayerBar';
import { useCasting } from '../../../hooks/useCasting';
import { usePersistentPlayerVolume } from '../../../hooks/usePersistentPlayerVolume';
import { useCastStore } from '../../../stores/castStore';
import { useRoomPreviewStore } from '../../../stores/roomPreviewStore';
import { useDesktopPlaybackCommands } from '../hooks/useDesktopPlaybackCommands';
import { useReleasePausedPlayer } from '../hooks/useReleasePausedPlayer';
import type { RoomActionData } from '../utils/actions/clientAction';
import {
  playerLayout,
  playerStageClass,
  playerSurfaceClass,
  playerViewportClass,
} from '../utils/playerLayout';
import type { DesktopInspectorToggles } from './DesktopInspectorToggles';
import type { DesktopLauncher } from './DesktopLauncher';

const importSoundCloudPlayer = () =>
  import('@vibes/ui/web/player/SoundCloudPlayer');
const importVideoPlayer = () => import('@vibes/ui/web/player/VideoPlayer');

interface RoomPlayerProps {
  desktopControls?: {
    TransportBar: typeof DesktopTransportBar;
    FloatingBar: typeof FloatingPlayerBar;
    InspectorToggles: typeof DesktopInspectorToggles;
    Launcher: typeof DesktopLauncher;
  };
  /** Desktop: a page covers the stage, so the player floats in the corner. */
  pip?: boolean;
  onExpandPip?: () => void;
  /** Desktop: pop playback out into the floating picture-in-picture window. */
  onPopOut?: () => void;
  /** Desktop floating player window: the video fills it above a slim bar. */
  floating?: boolean;
  minimized?: boolean;
  roomId: string;
  displayRoom: RoomV2 | null;
  addPlaylistItemHref: string;
  castHref: string;
  initialPlayback?: PlaybackStateV2;
  initialPreloadPlaylistItems?: PlaylistItem[];
  providers: Providers;
}

interface PlayerProps {
  allowUnmutedAutoplay?: boolean;
  autoplayOnly?: boolean;
  isVisible?: boolean;
  onEnded?: () => void;
  fill?: boolean;
  onProviderError?: (playlistItemId: string, errorCode: string | null) => void;
  onNeedsUserGestureChange?: (needsGesture: boolean) => void;
  playPromptRef?: RefObject<(() => void) | null>;
  onVideoVisibleChange?: (visible: boolean) => void;
  appContext?: 'platform' | 'cast';
  preloadPlaylistItem?: PlaylistItem | null;
  onLocalPause?: () => void;
  onLocalPlay?: () => void;
  onLocalSeek?: (positionMs: number) => void;
  onLocalAlignmentChange?: (isAligned: boolean) => void;
  showInitialPlaybackOverlay?: boolean;
  volume?: number;
}

type PlayerComponent = ComponentType<PlayerProps>;

interface PlayerLoadErrors {
  soundcloud: string | null;
  video: string | null;
}

interface AutoSkipHandlerProps {
  currentPlaylistItem: PlaylistItem | null;
  isPlaying: boolean;
  skip: (shouldShowToast?: boolean) => void;
  mode?: string;
}

const AutoSkipHandler = ({
  currentPlaylistItem,
  isPlaying,
  skip,
  mode,
}: AutoSkipHandlerProps) => {
  const actualPositionMs = usePlaybackStore((state) => state.actualPositionMs);
  const autoSkipRef = useRef<string | null>(null);

  useEffect(() => {
    if (!currentPlaylistItem?.id) {
      autoSkipRef.current = null;

      return;
    }

    if (mode !== 'host') return;

    if (!isPlaying || !currentPlaylistItem.duration) return;

    const durationMs = currentPlaylistItem.duration * 1000;
    const shouldAutoSkip = actualPositionMs >= durationMs - 750;

    if (shouldAutoSkip && autoSkipRef.current !== currentPlaylistItem.id) {
      autoSkipRef.current = currentPlaylistItem.id;
      skip(false);
    }
  }, [
    actualPositionMs,
    currentPlaylistItem?.id,
    currentPlaylistItem?.duration,
    mode,
    isPlaying,
    skip,
  ]);

  return null;
};

export const RoomPlayer = React.memo(
  ({
    desktopControls,
    pip = false,
    onExpandPip,
    onPopOut,
    floating = false,
    minimized = false,
    roomId,
    displayRoom,
    addPlaylistItemHref,
    castHref,
    initialPlayback,
    initialPreloadPlaylistItems,
    providers,
  }: RoomPlayerProps) => {
    /* 1. Hooks */
    const desktop = Boolean(desktopControls);
    const playbackFetcher = useFetcher<RoomActionData>();
    const failureFetcher = useFetcher<RoomActionData>();
    const reportedFailureRef = useRef<string | null>(null);
    const submittedRoom = useRef<string | null>(null);
    // WKWebView allows autoplay. Only web needs a standby player primed
    // during the user gesture. Desktop only needs the queue's empty state.
    const hasQueue = useQueueStore((state) => state.playlistItems.length > 0);
    const standbyItems = useQueueStore((state) =>
      desktop ? null : state.playlistItems,
    );
    const { isConnected, castDeviceName } = useCasting(roomId);
    const showCast = useCastStore((state) => state.isInitialized);
    const { volume, setVolume, toggleMuted } = usePersistentPlayerVolume();
    // A desktop room preview is heard on its own; this room keeps playing silently.
    const previewing = useRoomPreviewStore((state) => state.room !== null);
    const playerVolume = previewing ? 0 : volume;

    // Granular store subscriptions
    const isPlaying = usePlaybackStore((state) => state.isPlaying);
    const currentPlaylistItemFromStore = usePlaybackStore(
      (state) => state.currentPlaylistItem,
    );
    const setPlaybackState = usePlaybackStore(
      (state) => state.setPlaybackState,
    );
    const resetPlaybackState = usePlaybackStore(
      (state) => state.resetPlaybackState,
    );
    const hasLocalPlaybackChanges = usePlaybackStore(
      (state) => state.hasLocalPlaybackChanges,
    );
    const setLocalPlaybackAligned = usePlaybackStore(
      (state) => state.setLocalPlaybackAligned,
    );
    const setLocalPlayingState = usePlaybackStore(
      (state) => state.setLocalPlayingState,
    );
    const setLocalPlaybackPosition = usePlaybackStore(
      (state) => state.setLocalPlaybackPosition,
    );
    const isAdmin = useRoomStore((state) => state.isAdmin);

    /* 2. State & Computed */
    const currentPlaylistItem =
      currentPlaylistItemFromStore ||
      initialPlayback?.currentPlaylistItem ||
      null;
    const isHost = Boolean(
      displayRoom?.mode === 'host' &&
        displayRoom.userId &&
        displayRoom.hostId === displayRoom.userId,
    );
    const hasHostPlaybackAuthority = isHost;
    const canControlRoomPlayback =
      displayRoom?.mode !== 'host' || hasHostPlaybackAuthority;
    const restrictions = useRoomStore((state) =>
      state.room?.id === roomId ? state.members?.restrictions : undefined,
    );
    const now = useRestrictionClock(restrictions);
    const restricted = restrictionLabel(
      restrictions?.find((item) => item.userId === displayRoom?.userId),
      now,
    );
    const canSkipPlaylistItem =
      !restricted &&
      (canControlRoomPlayback || isAdmin) &&
      (isAdmin || Boolean(displayRoom?.settings.skipAllowed));

    const currentSourceType = currentPlaylistItem?.sourceType ?? null;
    const isSoundCloudTrack = currentSourceType === 'soundcloud';
    const isVideoTrack = currentSourceType === 'youtube';
    const released = useReleasePausedPlayer(
      desktop &&
        !floating &&
        !isConnected &&
        !isPlaying &&
        Boolean(currentPlaylistItem),
    );
    const enabledSources = displayRoom?.settings.enabledSources ?? [];
    const preloadSoundCloudPlaylistItem =
      standbyItems?.find(
        (playlistItem) => playlistItem.sourceType === 'soundcloud',
      ) ??
      initialPreloadPlaylistItems?.find(
        (playlistItem) => playlistItem.sourceType === 'soundcloud',
      ) ??
      null;
    const preloadVideoPlaylistItem =
      standbyItems?.find(
        (playlistItem) => playlistItem.sourceType === 'youtube',
      ) ??
      initialPreloadPlaylistItems?.find(
        (playlistItem) => playlistItem.sourceType === 'youtube',
      ) ??
      null;
    const shouldPrepareSoundCloudPlayer =
      isSoundCloudTrack ||
      (Boolean(preloadSoundCloudPlaylistItem) &&
        providers.includes('soundcloud') &&
        enabledSources.includes('soundcloud'));
    const shouldPrepareVideoPlayer =
      isVideoTrack ||
      (Boolean(preloadVideoPlaylistItem) &&
        providers.includes('youtube') &&
        enabledSources.includes('youtube'));

    const [SoundCloudPlayerComponent, setSoundCloudPlayerComponent] =
      useState<PlayerComponent | null>(null);
    const [VideoPlayerComponent, setVideoPlayerComponent] =
      useState<PlayerComponent | null>(null);
    const playPromptRef = useRef<(() => void) | null>(null);
    const [isPlaybackBlocked, setIsPlaybackBlocked] = useState(false);
    const [isVideoVisible, setIsVideoVisible] = useState(false);
    const [isSkipPending, setIsSkipPending] = useState(false);
    useLayoutEffect(() => {
      if (submittedRoom.current === roomId) return;
      submittedRoom.current = null;
      setIsSkipPending(false);
    }, [roomId]);
    const [playerLoadErrors, setPlayerLoadErrors] = useState<PlayerLoadErrors>({
      soundcloud: null,
      video: null,
    });
    const debugMountRef = useRef(false);

    /* 3. Handlers */
    const roomMode = displayRoom?.mode;
    const performPlaybackAction = useCallback(
      (action: 'pause' | 'play') => {
        if (!roomMode) return;

        if (roomMode === 'host' && !hasHostPlaybackAuthority) return;

        setLocalPlayingState(action === 'play', roomMode);

        if (roomMode === 'server') return;

        submittedRoom.current = roomId;
        playbackFetcher.submit(
          {
            action,
            intent: 'playback',
          },
          {
            action: `/${encodeURIComponent(roomId)}`,
            encType: 'application/json',
            method: 'post',
          },
        );
      },
      [
        roomMode,
        roomId,
        playbackFetcher,
        setLocalPlayingState,
        hasHostPlaybackAuthority,
      ],
    );

    const play = useCallback(() => {
      markPlaybackGestureUnlocked();
      performPlaybackAction('play');
    }, [performPlaybackAction]);

    const pause = useCallback(() => {
      performPlaybackAction('pause');
    }, [performPlaybackAction]);

    useEffect(() => {
      const handleKeyDown = (event: KeyboardEvent) => {
        if (
          event.code !== 'Space' ||
          event.repeat ||
          event.altKey ||
          event.ctrlKey ||
          event.metaKey ||
          event.shiftKey
        ) {
          return;
        }

        const target = event.target;

        if (
          target instanceof HTMLElement &&
          target.closest(
            'input, textarea, select, button, a, [contenteditable]:not([contenteditable="false"]), [role="button"], [role="slider"]',
          )
        ) {
          return;
        }

        const canPlay =
          canControlRoomPlayback && Boolean(currentPlaylistItem || hasQueue);

        if (!canPlay) return;

        event.preventDefault();

        if (isPlaying && !isPlaybackBlocked) {
          pause();

          return;
        }

        play();
      };

      window.addEventListener('keydown', handleKeyDown);

      return () => window.removeEventListener('keydown', handleKeyDown);
    }, [
      canControlRoomPlayback,
      currentPlaylistItem,
      isPlaybackBlocked,
      isPlaying,
      pause,
      play,
      hasQueue,
    ]);

    const handleLocalPause = useCallback(() => {
      if (roomMode === 'host') {
        pause();

        return;
      }

      if (roomMode === 'server') {
        setLocalPlayingState(false, roomMode);
      }
    }, [roomMode, pause, setLocalPlayingState]);

    const handleLocalPlay = useCallback(() => {
      if (roomMode === 'host') {
        if (usePlaybackStore.getState().isPlaying) return;

        play();

        return;
      }

      if (roomMode === 'server') {
        setLocalPlayingState(true, roomMode);
      }
    }, [roomMode, play, setLocalPlayingState]);

    const seek = useCallback(
      (positionMs: number) => {
        if (!hasHostPlaybackAuthority) return;

        submittedRoom.current = roomId;
        playbackFetcher.submit(
          {
            action: 'seek',
            intent: 'playback',
            positionMs,
          },
          {
            action: `/${encodeURIComponent(roomId)}`,
            encType: 'application/json',
            method: 'post',
          },
        );
      },
      [playbackFetcher, roomId, hasHostPlaybackAuthority],
    );

    const handleLocalSeek = useCallback(
      (positionMs: number) => {
        if (hasHostPlaybackAuthority) {
          seek(positionMs);

          return;
        }

        setLocalPlaybackPosition(positionMs);
      },
      [hasHostPlaybackAuthority, seek, setLocalPlaybackPosition],
    );

    const providerErrorRef = useRef<{
      playlistItemId: string;
      errorCode: string;
      roomId: string;
    } | null>(null);
    const handleProviderError = useCallback(
      (playlistItemId: string, errorCode: string | null) => {
        providerErrorRef.current = errorCode
          ? { playlistItemId, errorCode, roomId }
          : null;
        const reportKey = `${roomId}:${playlistItemId}`;
        if (!errorCode || reportedFailureRef.current === reportKey) return;
        reportedFailureRef.current = reportKey;
        failureFetcher.submit(
          { intent: 'reportPlaybackFailure', playlistItemId },
          {
            action: `/${encodeURIComponent(roomId)}`,
            encType: 'application/json',
            method: 'post',
          },
        );
      },
      [failureFetcher, roomId],
    );

    const skip = useCallback(
      (shouldShowFeedback = true) => {
        if (shouldShowFeedback) {
          setIsSkipPending(true);
        }

        submittedRoom.current = roomId;
        return playbackFetcher.submit(
          {
            intent: 'skip',
            ...(providerErrorRef.current?.roomId === roomId &&
              providerErrorRef.current?.playlistItemId ===
                currentPlaylistItem?.id && {
                playlistItemId: providerErrorRef.current.playlistItemId,
                errorCode: providerErrorRef.current.errorCode,
              }),
          },
          {
            action: `/${encodeURIComponent(roomId)}`,
            encType: 'application/json',
            method: 'post',
          },
        );
      },
      [playbackFetcher, roomId, currentPlaylistItem?.id],
    );

    const handleEnded = useCallback(() => {
      skip(false);
    }, [skip]);

    const reset = useCallback(() => {
      submittedRoom.current = roomId;
      playbackFetcher.submit(
        {
          intent: 'resetPlayback',
        },
        {
          action: `/${encodeURIComponent(roomId)}`,
          encType: 'application/json',
          method: 'post',
        },
      );
    }, [playbackFetcher, roomId]);

    useMediaSession({
      canPlay:
        canControlRoomPlayback && Boolean(currentPlaylistItem || hasQueue),
      canSkip: canSkipPlaylistItem && Boolean(currentPlaylistItem),
      currentPlaylistItem,
      isPlaying: isPlaying && !isPlaybackBlocked,
      onPause: pause,
      onPlay: play,
      onSkip: skip,
      onPrevious: () =>
        showToast('No rewinds here. The next banger awaits.', 'info'),
    });

    useDesktopPlaybackCommands({
      enabled: desktop,
      roomId,
      roomName: displayRoom?.name ?? null,
      currentPlaylistItem,
      isPlaying: isPlaying && !isPlaybackBlocked,
      canPlay:
        canControlRoomPlayback && Boolean(currentPlaylistItem || hasQueue),
      canSkip: canSkipPlaylistItem && Boolean(currentPlaylistItem),
      play,
      pause,
      skip,
      volume,
      setVolume,
      toggleMuted,
    });

    /* 4. Effects */
    useEffect(() => {
      if (!isVideoTrack || released) setIsVideoVisible(false);
    }, [isVideoTrack, released]);

    useEffect(() => {
      if (!currentPlaylistItem) return;
      const key = isSoundCloudTrack ? 'soundcloud' : 'video';
      setPlayerLoadErrors((prev) =>
        prev[key] ? { ...prev, [key]: null } : prev,
      );
    }, [isSoundCloudTrack, currentPlaylistItem]);

    useEffect(() => {
      if (playbackFetcher.state !== 'idle' || !playbackFetcher.data) return;
      if (submittedRoom.current !== roomId) return;

      const response = playbackFetcher.data;

      if (response.intent === 'skip') {
        setIsSkipPending(false);
      }

      if (response.error) {
        showToast(response.error, 'error');

        return;
      }

      if (response.playback) {
        if (response.intent === 'resetPlayback') {
          resetPlaybackState(response.playback, displayRoom?.mode);
        } else {
          setPlaybackState(response.playback, displayRoom?.mode);
        }
      }

      if (response.skip) {
        if (response.skip.skipped) {
          showToast('Skipped song', 'success');
        } else if (response.skip.alreadyVoted) {
          showToast(
            `Skip vote already counted (${response.skip.currentVotes}/${response.skip.requiredVotes})`,
            'info',
          );
        } else if (response.skip.voted) {
          showToast(
            `Skip vote added (${response.skip.currentVotes}/${response.skip.requiredVotes})`,
            'info',
          );
        }
      }
    }, [
      displayRoom?.mode,
      playbackFetcher.data,
      playbackFetcher.state,
      roomId,
      resetPlaybackState,
      setPlaybackState,
    ]);

    /* 5. Render */

    useEffect(() => {
      if (!shouldPrepareSoundCloudPlayer || SoundCloudPlayerComponent) return;

      let isMounted = true;
      const loadSoundCloudPlayer = async () => {
        const [loadErr, module] = await safeWrapAsync(importSoundCloudPlayer());
        const resolvedComponent = module?.SoundCloudPlayer;

        if (!isMounted || loadErr || !resolvedComponent) {
          if (loadErr) {
            console.error(
              '[RoomPlayer] SoundCloud player load failed',
              loadErr,
            );
            setPlayerLoadErrors((prev) => ({
              ...prev,
              soundcloud: 'Failed to load SoundCloud player',
            }));
          } else if (!resolvedComponent) {
            setPlayerLoadErrors((prev) => ({
              ...prev,
              soundcloud: 'SoundCloud player unavailable',
            }));
          }

          return;
        }

        setSoundCloudPlayerComponent(() => resolvedComponent);
      };

      loadSoundCloudPlayer();

      return () => {
        isMounted = false;
      };
    }, [shouldPrepareSoundCloudPlayer, SoundCloudPlayerComponent]);

    useEffect(() => {
      if (!shouldPrepareVideoPlayer || VideoPlayerComponent) return;

      let isMounted = true;
      const loadVideoPlayer = async () => {
        const [loadErr, module] = await safeWrapAsync(importVideoPlayer());
        const resolvedComponent = module?.VideoPlayer;

        if (!isMounted || loadErr || !resolvedComponent) {
          if (loadErr) {
            console.error('[RoomPlayer] Video player load failed', loadErr);
            setPlayerLoadErrors((prev) => ({
              ...prev,
              video: 'Failed to load video player',
            }));
          } else if (!resolvedComponent) {
            setPlayerLoadErrors((prev) => ({
              ...prev,
              video: 'Video player unavailable',
            }));
          }

          return;
        }

        setVideoPlayerComponent(() => resolvedComponent);
      };

      loadVideoPlayer();

      return () => {
        isMounted = false;
      };
    }, [shouldPrepareVideoPlayer, VideoPlayerComponent]);

    useEffect(() => {
      if (debugMountRef.current) return;

      debugMountRef.current = true;
      browserDebugLog('[RoomPlayer] mount', {
        roomId,
      });

      return () => {
        browserDebugLog('[RoomPlayer] unmount', {
          roomId,
        });
      };
    }, [roomId]);

    const mountLocalPlayer = !isConnected && !released;
    const mountVideo = mountLocalPlayer && (!desktop || isVideoTrack);
    const mountSoundCloud = mountLocalPlayer && (!desktop || isSoundCloudTrack);
    const isPlayerMissing =
      (isSoundCloudTrack && !SoundCloudPlayerComponent) ||
      (isVideoTrack && !VideoPlayerComponent);
    // Keep the server-rendered artwork in place until the video is visible.
    // When autoplay is blocked only the status changes to a play button.
    const showNowPlayingPanel =
      mountLocalPlayer &&
      (isPlayerMissing || (isVideoTrack && !isVideoVisible));
    const currentPlayerError = isSoundCloudTrack
      ? playerLoadErrors.soundcloud
      : isVideoTrack
        ? playerLoadErrors.video
        : null;

    const layout = playerLayout({ desktop, minimized, pip, floating });

    return (
      <div data-room-player-surface className={playerSurfaceClass[layout]}>
        {desktopControls && displayRoom && (
          <desktopControls.Launcher
            key={roomId}
            room={displayRoom}
            providers={providers}
            canAdd={
              !restricted &&
              (isAdmin || !displayRoom.settings.onlyAdminAddPlaylistItems)
            }
            canSkip={canSkipPlaylistItem}
            hasItem={Boolean(currentPlaylistItem)}
            isSkipping={isSkipPending}
            skip={skip}
          />
        )}
        {hasHostPlaybackAuthority && (
          <AutoSkipHandler
            currentPlaylistItem={currentPlaylistItem}
            isPlaying={isPlaying}
            skip={skip}
            mode="host"
          />
        )}

        {/* Player - Reserve height to prevent CLS */}
        <div className={playerStageClass[layout]}>
          {layout === 'desktop-pip' && (
            <button
              type="button"
              onClick={onExpandPip}
              title="Back to the player (Esc)"
              className="desktop-pip-bar"
            >
              <span className="min-w-0 flex-1 truncate text-left">
                {currentPlaylistItem?.title ?? 'Now Playing'}
              </span>
              <span aria-hidden="true" className="text-theme-subtle">
                ⤢
              </span>
            </button>
          )}
          <div
            data-player-viewport
            className={classNames(
              'border-theme relative isolate flex w-full origin-top-left overflow-hidden border bg-black',
              playerViewportClass[layout],
            )}
          >
            {minimized && (
              <Link
                aria-label={`Return to ${displayRoom?.name ?? 'room'}`}
                className="focus-visible:ring-secondary absolute inset-0 z-40 focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset"
                to={`/${encodeURIComponent(roomId)}`}
                prefetch="intent"
              >
                <span className="sr-only">Return to room</span>
              </Link>
            )}
            {VideoPlayerComponent && mountVideo && (
              <div
                className={classNames(
                  'absolute inset-0 flex items-center justify-center bg-black',
                  !isVideoTrack && 'pointer-events-none opacity-0',
                )}
              >
                <VideoPlayerComponent
                  allowUnmutedAutoplay
                  autoplayOnly={desktop}
                  fill
                  onLocalAlignmentChange={setLocalPlaybackAligned}
                  {...((hasHostPlaybackAuthority ||
                    displayRoom?.mode === 'server') && {
                    onLocalPause: handleLocalPause,
                    onLocalPlay: handleLocalPlay,
                  })}
                  {...((hasHostPlaybackAuthority ||
                    displayRoom?.mode === 'server') && {
                    onLocalSeek: handleLocalSeek,
                  })}
                  {...(hasHostPlaybackAuthority && {
                    onEnded: handleEnded,
                  })}
                  isVisible={!isConnected && isVideoTrack}
                  onProviderError={handleProviderError}
                  onNeedsUserGestureChange={setIsPlaybackBlocked}
                  playPromptRef={playPromptRef}
                  onVideoVisibleChange={setIsVideoVisible}
                  appContext="platform"
                  preloadPlaylistItem={preloadVideoPlaylistItem}
                  volume={playerVolume}
                />
              </div>
            )}
            {isConnected && castDeviceName && (
              <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center">
                <div className="panel-surface text-theme shadow-playback-badge flex items-center gap-3 rounded-full px-5 py-2 text-sm">
                  <span className="bg-primary h-2.5 w-2.5 animate-pulse rounded-full" />
                  <span className="font-medium">
                    Casting to {castDeviceName}
                  </span>
                </div>
              </div>
            )}
            {currentPlaylistItem && showNowPlayingPanel && (
              <div className="min-h-player-min">
                <PlayerLoading
                  playlistItem={currentPlaylistItem}
                  {...(isVideoTrack &&
                    isPlaybackBlocked && {
                      onPlay: () => playPromptRef.current?.(),
                    })}
                  {...(currentPlayerError && { status: currentPlayerError })}
                />
              </div>
            )}
            {SoundCloudPlayerComponent && mountSoundCloud && (
              <div
                className={classNames(
                  'absolute inset-0',
                  (!isSoundCloudTrack || isConnected) &&
                    'pointer-events-none opacity-0',
                )}
              >
                <SoundCloudPlayerComponent
                  allowUnmutedAutoplay
                  autoplayOnly={desktop}
                  fill
                  onLocalAlignmentChange={setLocalPlaybackAligned}
                  {...((hasHostPlaybackAuthority ||
                    displayRoom?.mode === 'server') && {
                    onLocalPlay: handleLocalPlay,
                  })}
                  onProviderError={handleProviderError}
                  onNeedsUserGestureChange={setIsPlaybackBlocked}
                  {...(hasHostPlaybackAuthority && {
                    onEnded: handleEnded,
                  })}
                  isVisible={!isConnected && isSoundCloudTrack}
                  preloadPlaylistItem={preloadSoundCloudPlaylistItem}
                  showInitialPlaybackOverlay={!desktop}
                  volume={playerVolume}
                />
              </div>
            )}
            {!currentPlaylistItem && hasQueue && (
              <div className="absolute inset-0 flex items-center justify-center bg-black">
                {/* SIGNAL CRT */}
                <div className="pointer-events-none absolute inset-0 z-1 overflow-hidden">
                  <div className="vhs-scanlines h-full w-full animate-none! opacity-20 mix-blend-overlay" />
                  <div className="crt-overlay pointer-events-none !absolute inset-0 !z-2 opacity-10" />
                </div>
                <div className="relative z-10 text-center">
                  <div className="border-theme bg-theme-surface mb-4 inline-flex h-12 w-12 items-center justify-center rounded-full border">
                    <div className="border-theme border-t-primary h-6 w-6 animate-spin rounded-full border-2" />
                  </div>
                  <p className="text-theme-muted text-sm">Loading song...</p>
                </div>
              </div>
            )}
            {!currentPlaylistItem && !hasQueue && (
              <div className="absolute inset-0 flex items-center justify-center overflow-hidden bg-black">
                {/* SIGNAL CRT */}
                <div className="pointer-events-none absolute inset-0 z-1 overflow-hidden">
                  <div className="vhs-scanlines h-full w-full animate-none! opacity-20 mix-blend-overlay" />
                  <div className="crt-overlay pointer-events-none !absolute inset-0 !z-2 opacity-10" />
                </div>
                <div className="relative z-10 text-center">
                  <div className="border-theme text-2xs text-theme-muted tracking-label mb-6 inline-flex items-center rounded-full border px-4 py-2">
                    NO SIGNAL
                  </div>
                  <h3 className="font-display text-theme mb-2 text-base">
                    Add a {displayRoom?.roomType === 'WATCH' ? 'video' : 'song'}{' '}
                    to light up the room
                  </h3>
                  <p className="text-theme-muted text-xs">
                    {displayRoom?.roomType === 'WATCH'
                      ? 'Pick a video and watch together.'
                      : 'Pick a song and listen together.'}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Controls (always below video) */}
        {desktopControls && floating && (
          <desktopControls.FloatingBar
            roomName={displayRoom?.name ?? roomId}
            currentPlaylistItem={currentPlaylistItem}
            isPlaying={isPlaying && !isPlaybackBlocked}
            canPlay={
              canControlRoomPlayback && Boolean(currentPlaylistItem || hasQueue)
            }
            canSkip={canSkipPlaylistItem && Boolean(currentPlaylistItem)}
            isSkipping={isSkipPending}
            onPlay={play}
            onPause={pause}
            onSkip={skip}
          />
        )}
        {desktopControls && !floating && (
          <desktopControls.TransportBar
            compact={minimized}
            roomType={displayRoom?.roomType ?? 'MUSIC'}
            currentPlaylistItem={currentPlaylistItem}
            isPlaying={isPlaying && !isPlaybackBlocked}
            canPlay={
              canControlRoomPlayback && Boolean(currentPlaylistItem || hasQueue)
            }
            canSkip={canSkipPlaylistItem && Boolean(currentPlaylistItem)}
            isSkipping={isSkipPending}
            showReset={
              Boolean(currentPlaylistItem) && hasLocalPlaybackChanges && !isHost
            }
            isHost={isHost}
            onPlay={play}
            onPause={pause}
            onSkip={skip}
            onReset={reset}
            volume={volume}
            onVolumeChange={setVolume}
            onToggleMuted={toggleMuted}
            {...(onPopOut && { onPopOut })}
            {...(!minimized && {
              aside: <desktopControls.InspectorToggles roomId={roomId} />,
            })}
          />
        )}
        {!desktop && (
          <PlayerControls
            compact={minimized}
            roomType={displayRoom?.roomType ?? 'MUSIC'}
            isPlaying={isPlaying && !isPlaybackBlocked}
            canPlay={
              canControlRoomPlayback && Boolean(currentPlaylistItem || hasQueue)
            }
            canSkip={canSkipPlaylistItem && Boolean(currentPlaylistItem)}
            isSkipping={isSkipPending}
            showReset={
              Boolean(currentPlaylistItem) && hasLocalPlaybackChanges && !isHost
            }
            onPlay={play}
            onPause={pause}
            onSkip={skip}
            onReset={reset}
            addPlaylistItemHref={addPlaylistItemHref}
            castHref={castHref}
            showCast={showCast}
            isCasting={isConnected}
            castDeviceName={castDeviceName}
            volume={volume}
            onVolumeChange={setVolume}
            onToggleMuted={toggleMuted}
          />
        )}
      </div>
    );
  },
);
