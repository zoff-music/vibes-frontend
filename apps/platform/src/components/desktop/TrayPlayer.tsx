import { classNames, safeWrapAsync } from '@vibes/shared';
import {
  formatPlaybackMilliseconds,
  getPlaybackPresentation,
} from '@vibes/ui/shared';
import {
  PauseIcon,
  PlayIcon,
  PlaylistItemArtwork,
  SkipIcon,
  VolumeIcon,
  VolumeMutedIcon,
} from '@vibes/ui/web';
import { useEffect, useRef, useState } from 'preact/hooks';
import {
  type DesktopNowPlaying,
  type DesktopPlaybackCommand,
  desktopBridge,
} from '../../utils/desktopBridge';
import { focusRing, toolButton, toolIdle } from './desktopStyles';

function send(command: DesktopPlaybackCommand) {
  void safeWrapAsync(
    desktopBridge()?.trayCommand?.(command) ?? Promise.resolve(),
  );
}

/** The playing window's state, pushed by the main process on every change. */
function useTrayState() {
  const [state, setState] = useState<DesktopNowPlaying | null>(null);

  useEffect(() => {
    const onState = (event: Event) =>
      setState((event as CustomEvent<DesktopNowPlaying | null>).detail);
    window.addEventListener('zoff-tray', onState);
    void desktopBridge()
      ?.trayState?.()
      .then((initial) => setState((current) => current ?? initial));

    return () => window.removeEventListener('zoff-tray', onState);
  }, []);

  return [state, setState] as const;
}

function positionNow(state: DesktopNowPlaying) {
  if (!state.isPlaying) return state.positionMs;

  return state.positionMs + Math.max(0, Date.now() - state.positionAt);
}

/** Extrapolates the room position between updates, once a second. */
function usePosition(state: DesktopNowPlaying) {
  const [position, setPosition] = useState(() => positionNow(state));

  useEffect(() => {
    setPosition(positionNow(state));
    if (!state.isPlaying) return;
    const timer = setInterval(() => setPosition(positionNow(state)), 1000);

    return () => clearInterval(timer);
  }, [state]);

  return getPlaybackPresentation(position, state.durationMs);
}

interface TrackProps {
  state: DesktopNowPlaying;
}

function Progress({ state }: TrackProps) {
  const { boundedPositionMs, progress } = usePosition(state);

  return (
    <div className="mt-3 flex items-center gap-2">
      <span className="text-theme-muted text-caption w-9 shrink-0 text-right font-mono tabular-nums">
        {formatPlaybackMilliseconds(boundedPositionMs)}
      </span>
      <div
        role="progressbar"
        aria-label="Song progress"
        aria-valuemin={0}
        aria-valuemax={Math.round(state.durationMs / 1000)}
        aria-valuenow={Math.round(boundedPositionMs / 1000)}
        className="relative h-1 flex-1 overflow-hidden rounded-full bg-black/10 dark:bg-white/14"
      >
        <div
          className="gradient-playback absolute inset-0 origin-left"
          style={{ transform: `scaleX(${progress})` }}
        />
      </div>
      <span className="text-theme-muted text-caption w-9 shrink-0 font-mono tabular-nums">
        {formatPlaybackMilliseconds(state.durationMs)}
      </span>
    </div>
  );
}

interface VolumeProps {
  volume: number;
  onChange: (volume: number) => void;
}

function Volume({ volume, onChange }: VolumeProps) {
  const restore = useRef(volume || 50);
  if (volume > 0) restore.current = volume;

  return (
    <div className="flex min-w-0 flex-1 items-center gap-1.5">
      <button
        type="button"
        aria-label={volume === 0 ? 'Unmute' : 'Mute'}
        title={volume === 0 ? 'Unmute' : 'Mute'}
        onClick={() => onChange(volume === 0 ? restore.current : 0)}
        className={classNames(toolButton, toolIdle)}
      >
        {volume === 0 && <VolumeMutedIcon className="size-4" />}
        {volume > 0 && <VolumeIcon className="size-4" />}
      </button>
      <div className="relative flex h-5 min-w-0 flex-1 items-center select-none">
        <div className="absolute inset-x-0 h-1 overflow-hidden rounded-full bg-black/10 dark:bg-white/14">
          <div
            className="gradient-volume absolute inset-0"
            style={{ clipPath: `inset(0 ${100 - volume}% 0 0)` }}
          />
        </div>
        <input
          aria-label="Volume"
          aria-valuetext={`${volume} percent`}
          className="range-volume absolute inset-0 h-5 w-full cursor-pointer appearance-none bg-transparent"
          max="100"
          min="0"
          onInput={(event) => onChange(Number(event.currentTarget.value))}
          type="range"
          value={volume}
        />
      </div>
    </div>
  );
}

interface NowPlayingProps {
  state: DesktopNowPlaying;
  onVolume: (volume: number) => void;
}

function NowPlaying({ state, onVolume }: NowPlayingProps) {
  const playbackLabel = state.isPlaying ? 'Pause' : 'Play';
  const skipLabel = state.canSkip ? 'Skip' : 'Skipping is off in this room';

  return (
    <>
      <button
        type="button"
        onClick={() => send('open')}
        title="Open room"
        className={classNames(
          'hover:bg-theme-hover -m-1.5 flex w-[calc(100%+0.75rem)] min-w-0 items-center gap-3 rounded-xl p-1.5 text-left transition-colors',
          focusRing,
        )}
      >
        <PlaylistItemArtwork
          thumbnailUrl={state.thumbnailUrl ?? ''}
          width={64}
          height={64}
          fetchPriority="high"
          className="border-theme size-16 shrink-0 rounded-lg border object-cover"
        />
        <span className="min-w-0 flex-1">
          <span className="text-theme line-clamp-2 text-sm leading-snug font-medium">
            {state.title}
          </span>
          <span className="text-theme-muted mt-0.5 block truncate text-xs">
            {state.publisher || state.roomName}
          </span>
        </span>
      </button>

      {state.durationMs > 0 && <Progress state={state} />}

      <div className="mt-2 flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => send('play-pause')}
          disabled={!state.canPlay}
          aria-label={playbackLabel}
          title={playbackLabel}
          className={classNames(
            'border-theme bg-theme-elevated text-theme hover:bg-theme-hover inline-flex size-9 shrink-0 items-center justify-center rounded-full border shadow-xs transition-colors disabled:opacity-35',
            focusRing,
          )}
        >
          {state.isPlaying && <PauseIcon className="size-4 fill-current" />}
          {!state.isPlaying && (
            <PlayIcon className="ml-0.5 size-4 fill-current" />
          )}
        </button>
        <span title={skipLabel} className="inline-flex">
          <button
            type="button"
            onClick={() => send('next')}
            disabled={!state.canSkip}
            aria-label={skipLabel}
            className={classNames(toolButton, toolIdle)}
          >
            <SkipIcon className="size-4" />
          </button>
        </span>
        <span
          aria-hidden="true"
          className="mx-1 h-5 w-px"
          style={{ background: 'var(--theme-border)' }}
        />
        <Volume volume={state.volume} onChange={onVolume} />
      </div>
    </>
  );
}

function NothingPlaying() {
  return (
    <div className="flex items-center gap-3">
      <span
        aria-hidden="true"
        className="bg-theme-hover text-theme-muted flex size-16 shrink-0 items-center justify-center rounded-lg font-mono text-lg"
      >
        ゾフ
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-theme text-sm font-medium">Nothing playing</p>
        <p className="text-theme-muted mt-0.5 text-xs">
          Open a room to start listening.
        </p>
        <button
          type="button"
          onClick={() => send('open')}
          className={classNames(
            'text-theme hover:bg-theme-hover border-theme mt-2 inline-flex h-7 items-center rounded-md border px-2.5 text-xs font-medium transition-colors',
            focusRing,
          )}
        >
          Open Zoff
        </button>
      </div>
    </div>
  );
}

/** Keeps the borderless popover window exactly as tall as its card. */
function useFitWindow() {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    let last = 0;
    const observer = new ResizeObserver(() => {
      const height = Math.ceil(element.getBoundingClientRect().height);
      if (height === last) return;
      last = height;
      void safeWrapAsync(
        desktopBridge()?.trayResize?.(height) ?? Promise.resolve(),
      );
    });
    observer.observe(element);

    return () => observer.disconnect();
  }, []);

  return ref;
}

/**
 * The menu bar / system tray popover: what is playing, where in it the room
 * is, play/pause, skip when the room allows it, and volume.
 */
export function TrayPlayer() {
  const [state, setState] = useTrayState();
  const ref = useFitWindow();
  const playing = state?.roomId && state.title ? state : null;

  const onVolume = (volume: number) => {
    setState((current) => current && { ...current, volume });
    send(`volume:${volume}`);
  };

  return (
    <main
      ref={ref}
      className="tray-player text-theme bg-theme-surface border-theme overflow-hidden rounded-2xl border p-3.5 select-none"
    >
      {playing && <NowPlaying state={playing} onVolume={onVolume} />}
      {!playing && <NothingPlaying />}
    </main>
  );
}
