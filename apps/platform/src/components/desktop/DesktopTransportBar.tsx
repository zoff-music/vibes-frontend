import type { PlaylistItem, RoomType } from '@vibes/models';
import {
  classNames,
  getProviderItemUrl,
  usePlaybackStore,
} from '@vibes/shared';
import {
  formatPlaybackMilliseconds,
  getPlaybackPresentation,
} from '@vibes/ui/shared';
import {
  PauseIcon,
  PlayIcon,
  PlaylistItemArtwork,
  ProviderAttributionMark,
  ResetIcon,
  SkipIcon,
  VolumeIcon,
  VolumeMutedIcon,
} from '@vibes/ui/web';
import React, { useEffect, useRef } from 'preact/compat';
import { focusRing, toolButton, toolIdle } from './desktopStyles';
import { LibraryIcon } from './LibraryIcon';
import { roomTone } from './roomTone';

interface DesktopTransportBarProps {
  compact?: boolean;
  roomType: RoomType;
  currentPlaylistItem: PlaylistItem | null;
  isPlaying: boolean;
  canPlay: boolean;
  canSkip: boolean;
  isSkipping: boolean;
  showReset: boolean;
  isHost: boolean;
  onPlay: () => void;
  onPause: () => void;
  onSkip: () => void;
  onReset: () => void;
  volume: number;
  onVolumeChange: (volume: number) => void;
  onToggleMuted: () => void;
  onPopOut?: () => void;
  /** Right-hand controls before the volume, e.g. inspector toggles. */
  aside?: React.ReactNode;
}

const VOLUME_WHEEL_STEP = 5;

interface DesktopProgressTrackProps {
  durationMs: number;
}

function DesktopProgressTrack({ durationMs }: DesktopProgressTrackProps) {
  const authoritativePlayback = usePlaybackStore(
    (state) => state.authoritativePlayback,
  );
  const getAuthoritativePositionMs = usePlaybackStore(
    (state) => state.getAuthoritativePositionMs,
  );
  const fillRef = useRef<HTMLDivElement>(null);
  const timeRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    let lastSec = -1;

    const sync = () => {
      const posMs = getAuthoritativePositionMs();
      const { boundedPositionMs, progress } = getPlaybackPresentation(
        posMs,
        durationMs,
      );
      if (fillRef.current) {
        fillRef.current.style.transform = `scaleX(${progress})`;
      }
      const nextSec = Math.floor(boundedPositionMs / 1000);
      if (nextSec !== lastSec) {
        lastSec = nextSec;
        const label = formatPlaybackMilliseconds(nextSec * 1000);
        const timeEl = timeRef.current;
        if (timeEl) {
          if (timeEl.firstChild) {
            timeEl.firstChild.nodeValue = label;
          } else {
            timeEl.textContent = label;
          }
        }
      }

      if (!authoritativePlayback.isPlaying || document.hidden) return;
      const msToNextSecond = Math.max(100, 1000 - (boundedPositionMs % 1000));
      timer = setTimeout(sync, msToNextSecond);
    };

    const stop = () => {
      if (!timer) return;
      clearTimeout(timer);
      timer = null;
    };

    const onVisibility = () => {
      stop();
      if (!document.hidden) sync();
    };

    sync();
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      stop();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [authoritativePlayback, durationMs, getAuthoritativePositionMs]);

  const initialSec = Math.floor(authoritativePlayback.positionMs / 1000);
  const initialProgress = getPlaybackPresentation(
    initialSec * 1000,
    durationMs,
  ).progress;

  return (
    <div className="flex w-full items-center gap-2">
      <span
        ref={timeRef}
        className="text-theme-muted text-caption inline-flex h-4 w-10 shrink-0 items-center justify-end font-mono leading-none tabular-nums [contain:strict]"
      >
        {formatPlaybackMilliseconds(initialSec * 1000)}
      </span>
      <div
        aria-hidden="true"
        className="relative h-1 flex-1 overflow-hidden rounded-full bg-black/10 dark:bg-white/14"
      >
        <div
          ref={fillRef}
          className="gradient-playback absolute inset-0 origin-left"
          style={{ transform: `scaleX(${initialProgress})` }}
        />
      </div>
      <span className="text-theme-muted text-caption inline-flex h-4 w-10 shrink-0 items-center font-mono leading-none tabular-nums [contain:strict]">
        {formatPlaybackMilliseconds(durationMs)}
      </span>
    </div>
  );
}

interface DesktopVolumeSliderProps {
  compact?: boolean;
  volume: number;
  onVolumeChange: (volume: number) => void;
  onToggleMuted: () => void;
}

function DesktopVolumeSlider({
  compact = false,
  volume,
  onVolumeChange,
  onToggleMuted,
}: DesktopVolumeSliderProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const handleWheel = (event: WheelEvent) => {
      if (event.deltaY === 0) return;
      event.preventDefault();
      const delta = event.deltaY < 0 ? VOLUME_WHEEL_STEP : -VOLUME_WHEEL_STEP;
      onVolumeChange(Math.min(100, Math.max(0, volume + delta)));
    };

    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, [onVolumeChange, volume]);

  return (
    <div ref={containerRef} className="flex items-center gap-1.5">
      <button
        type="button"
        aria-label={volume === 0 ? 'Unmute player' : 'Mute player'}
        title={volume === 0 ? 'Unmute' : 'Mute'}
        onClick={onToggleMuted}
        className={classNames(toolButton, toolIdle)}
      >
        {volume === 0 && <VolumeMutedIcon className="size-4" />}
        {volume > 0 && <VolumeIcon className="size-4" />}
      </button>
      <div
        className={classNames(
          'relative flex h-5 items-center select-none',
          compact ? 'w-18' : 'w-18 @4xl:w-24',
        )}
      >
        <div className="absolute inset-x-0 h-1 overflow-hidden rounded-full bg-black/10 dark:bg-white/14">
          <div
            className="gradient-volume absolute inset-0"
            style={{ clipPath: `inset(0 ${100 - volume}% 0 0)` }}
          />
        </div>
        <input
          aria-label="Player volume"
          aria-valuetext={`${volume} percent`}
          className="range-volume absolute inset-0 h-5 w-full cursor-pointer appearance-none bg-transparent"
          max="100"
          min="0"
          onInput={(event) => onVolumeChange(Number(event.currentTarget.value))}
          type="range"
          value={volume}
        />
      </div>
    </div>
  );
}

function PictureInPictureIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
      className="size-4"
    >
      <rect x="1.75" y="2.75" width="12.5" height="10.5" rx="1.75" />
      <rect x="7.5" y="7.25" width="4.75" height="3.75" rx="0.75" />
    </svg>
  );
}

export const DesktopTransportBar = React.memo(function DesktopTransportBar({
  compact = false,
  roomType,
  currentPlaylistItem,
  isPlaying,
  canPlay,
  canSkip,
  isSkipping,
  showReset,
  isHost,
  onPlay,
  onPause,
  onSkip,
  onReset,
  volume,
  onVolumeChange,
  onToggleMuted,
  onPopOut,
  aside,
}: DesktopTransportBarProps) {
  const playbackLabel = isPlaying ? 'Pause' : 'Play';
  const providerUrl = currentPlaylistItem
    ? getProviderItemUrl(
        currentPlaylistItem.sourceType,
        currentPlaylistItem.sourceId,
        currentPlaylistItem.providerUrl,
      )
    : null;

  if (compact) {
    return (
      <div className="flex h-11 items-center gap-1.5 pt-1.5">
        <button
          type="button"
          onClick={isPlaying ? onPause : onPlay}
          disabled={!canPlay}
          aria-label={playbackLabel}
          title={playbackLabel}
          className={classNames(
            'inline-flex size-8 shrink-0 items-center justify-center rounded-md bg-theme-hover text-theme transition-colors hover:bg-primary/20 disabled:opacity-35',
            focusRing,
          )}
        >
          {isPlaying && <PauseIcon className="size-4 fill-current" />}
          {!isPlaying && <PlayIcon className="ml-0.5 size-4 fill-current" />}
        </button>

        <button
          type="button"
          onClick={onSkip}
          disabled={!canSkip || isSkipping}
          aria-label="Skip"
          title="Skip"
          className={classNames(toolButton, toolIdle)}
        >
          <SkipIcon className="size-4" />
        </button>

        <span className="text-theme-muted min-w-0 flex-1 truncate px-1 text-xs">
          {currentPlaylistItem?.title ?? 'Nothing playing'}
        </span>

        {onPopOut && (
          <button
            type="button"
            onClick={onPopOut}
            aria-label="Open floating player"
            title="Open floating player"
            className={classNames(toolButton, toolIdle)}
          >
            <PictureInPictureIcon />
          </button>
        )}

        <DesktopVolumeSlider
          compact
          volume={volume}
          onVolumeChange={onVolumeChange}
          onToggleMuted={onToggleMuted}
        />
      </div>
    );
  }

  return (
    <section
      aria-label="Playback controls"
      className="desktop-transport border-theme bg-theme-surface @container col-span-full row-start-2 grid h-18 shrink-0 grid-cols-[minmax(0,1fr)_minmax(12rem,1.2fr)_minmax(0,1fr)] items-center gap-4 border-t px-4"
    >
      {/* Left: Now Playing track & compliant provider attribution */}
      <div className="flex min-w-0 items-center gap-2.5">
        {currentPlaylistItem && (
          <>
            <PlaylistItemArtwork
              thumbnailUrl={currentPlaylistItem.thumbnailUrl}
              width={44}
              height={44}
              fetchPriority="high"
              className="border-theme size-11 shrink-0 rounded-lg border object-cover"
            />
            <div className="min-w-0">
              <p
                title={currentPlaylistItem.title}
                className="text-theme truncate text-xs leading-snug font-medium"
              >
                {currentPlaylistItem.title}
              </p>
              <p className="text-theme-muted text-caption mt-0.5 truncate">
                {currentPlaylistItem.publisher || 'Unknown Artist'}
              </p>
            </div>
            <ProviderAttributionMark
              provider={currentPlaylistItem.sourceType}
              title={currentPlaylistItem.title}
              {...(providerUrl && { href: providerUrl })}
            />
          </>
        )}
        {!currentPlaylistItem && (
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              aria-hidden="true"
              className={classNames(
                'flex size-9 shrink-0 items-center justify-center rounded-lg',
                roomTone(roomType),
              )}
            >
              <LibraryIcon
                name={roomType === 'WATCH' ? 'watch' : 'music'}
                className="size-4"
              />
            </span>
            <div className="min-w-0">
              <p className="text-theme truncate text-xs font-medium">
                Nothing playing
              </p>
              <p className="text-theme-muted text-caption truncate">
                {roomType === 'WATCH'
                  ? 'Add a video to start watching'
                  : 'Add a song to start listening'}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Center: Transport buttons + progress track */}
      <div className="mx-auto flex w-full max-w-md min-w-0 flex-col items-center gap-1">
        {/* Fixed symmetric 3-slot grid so Reset appearing/disappearing causes zero CLS. */}
        <div className="grid grid-cols-[1.75rem_auto_1.75rem] items-center justify-items-center gap-2">
          <div className="flex size-7 items-center justify-center">
            {showReset && (
              <button
                type="button"
                onClick={onReset}
                aria-label="Resync playback"
                title="Resync playback with room"
                className={classNames(
                  toolButton,
                  'text-cyan-700 dark:text-secondary',
                )}
              >
                <ResetIcon className="size-4" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={isPlaying ? onPause : onPlay}
            disabled={!canPlay}
            aria-label={playbackLabel}
            title={`${playbackLabel} (Space)`}
            className={classNames(
              'inline-flex size-8 shrink-0 items-center justify-center rounded-full border border-theme bg-theme-elevated text-theme shadow-xs transition-colors hover:bg-theme-hover disabled:opacity-35',
              focusRing,
            )}
          >
            {isPlaying && <PauseIcon className="size-4 fill-current" />}
            {!isPlaying && <PlayIcon className="ml-0.5 size-4 fill-current" />}
          </button>

          <button
            type="button"
            onClick={onSkip}
            disabled={!canSkip || isSkipping}
            aria-label="Skip"
            title="Skip"
            className={classNames(toolButton, toolIdle)}
          >
            <SkipIcon className="size-4" />
          </button>
        </div>

        {currentPlaylistItem && currentPlaylistItem.duration > 0 && (
          <DesktopProgressTrack
            durationMs={currentPlaylistItem.duration * 1000}
          />
        )}
        {(!currentPlaylistItem || currentPlaylistItem.duration <= 0) && (
          <div className="flex w-full items-center gap-2">
            <span className="text-theme-subtle text-caption w-10 text-right font-mono tabular-nums">
              0:00
            </span>
            <div className="bg-theme-hover h-1 flex-1 rounded-full" />
            <span className="text-theme-subtle text-caption w-10 font-mono tabular-nums">
              0:00
            </span>
          </div>
        )}
      </div>

      {/* Right: Host status + Volume */}
      <div className="flex items-center justify-end gap-3">
        {isHost && (
          <span className="bg-secondary/15 dark:text-secondary text-caption rounded-full px-2 py-0.5 font-medium text-cyan-800">
            Hosting
          </span>
        )}
        {aside}
        {onPopOut && (
          <button
            type="button"
            onClick={onPopOut}
            aria-label="Open floating player"
            title="Open floating player"
            className={classNames(toolButton, toolIdle)}
          >
            <PictureInPictureIcon />
          </button>
        )}
        <DesktopVolumeSlider
          volume={volume}
          onVolumeChange={onVolumeChange}
          onToggleMuted={onToggleMuted}
        />
      </div>
    </section>
  );
});
