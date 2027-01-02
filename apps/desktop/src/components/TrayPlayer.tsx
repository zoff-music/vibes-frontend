import { classNames, DEFAULT_PLAYLIST_ITEM_THUMBNAIL } from '@vibes/shared';
import {
  PauseIcon,
  PlayIcon,
  SkipIcon,
  VolumeIcon,
  VolumeMutedIcon,
} from '@vibes/ui/web';
import { focusRing, toolButton, toolIdle } from '../utils/desktopStyles';

function Progress() {
  return (
    <div id="progress" className="mt-3 flex items-center gap-2">
      <span
        id="elapsed"
        className="text-theme-muted text-caption w-9 shrink-0 text-right font-mono tabular-nums"
      />
      <div
        role="progressbar"
        aria-label="Song progress"
        aria-valuemin={0}
        aria-valuemax={0}
        aria-valuenow={0}
        className="relative h-1 flex-1 overflow-hidden rounded-full bg-black/10 dark:bg-white/14"
      >
        <div
          id="position"
          className="gradient-playback absolute inset-0 origin-left"
        />
      </div>
      <span
        id="duration"
        className="text-theme-muted text-caption w-9 shrink-0 font-mono tabular-nums"
      />
    </div>
  );
}

function Volume() {
  return (
    <div className="flex min-w-0 flex-1 items-center gap-1.5">
      <button
        id="mute"
        type="button"
        data-command="mute"
        aria-label="Mute"
        title="Mute"
        className={classNames(toolButton, toolIdle)}
      >
        <span id="muted" hidden>
          <VolumeMutedIcon className="size-4" />
        </span>
        <span id="audible">
          <VolumeIcon className="size-4" />
        </span>
      </button>
      <div className="relative flex h-5 min-w-0 flex-1 items-center select-none">
        <div className="absolute inset-x-0 h-1 overflow-hidden rounded-full bg-black/10 dark:bg-white/14">
          <div id="volume-fill" className="gradient-volume absolute inset-0" />
        </div>
        <input
          id="volume"
          aria-label="Volume"
          className="range-volume absolute inset-0 h-5 w-full cursor-pointer appearance-none bg-transparent"
          max="100"
          min="0"
          type="range"
        />
      </div>
    </div>
  );
}

function NowPlaying() {
  return (
    <div id="track" hidden>
      <button
        type="button"
        data-command="open"
        title="Open room"
        className={classNames(
          'hover:bg-theme-hover -m-1.5 flex w-[calc(100%+0.75rem)] min-w-0 items-center gap-3 rounded-xl p-1.5 text-left transition-colors',
          focusRing,
        )}
      >
        <picture className="shrink-0">
          <img
            id="cover"
            alt=""
            src={DEFAULT_PLAYLIST_ITEM_THUMBNAIL}
            width={64}
            height={64}
            decoding="async"
            fetchPriority="high"
            className="border-theme size-16 shrink-0 rounded-lg border object-cover"
          />
        </picture>
        <span className="min-w-0 flex-1">
          <span
            id="title"
            className="text-theme line-clamp-2 text-sm leading-snug font-medium"
          />
          <span
            id="artist"
            className="text-theme-muted mt-0.5 block truncate text-xs"
          />
        </span>
      </button>
      <Progress />
      <div className="mt-2 flex items-center gap-1.5">
        <button
          id="playback"
          type="button"
          data-command="play-pause"
          aria-label="Play"
          title="Play"
          className={classNames(
            'border-theme bg-theme-elevated text-theme hover:bg-theme-hover inline-flex size-9 shrink-0 items-center justify-center rounded-full border shadow-xs transition-colors disabled:opacity-35',
            focusRing,
          )}
        >
          <span id="pause" hidden>
            <PauseIcon className="size-4 fill-current" />
          </span>
          <span id="play">
            <PlayIcon className="ml-0.5 size-4 fill-current" />
          </span>
        </button>
        <span id="skip-hint" className="inline-flex">
          <button
            id="skip"
            type="button"
            data-command="next"
            aria-label="Skip"
            className={classNames(toolButton, toolIdle)}
          >
            <SkipIcon className="size-4" />
          </button>
        </span>
        <span
          aria-hidden="true"
          className="mx-1 h-5 w-px bg-[var(--theme-border)]"
        />
        <Volume />
      </div>
    </div>
  );
}

function NothingPlaying() {
  return (
    <div id="empty" className="flex items-center gap-3">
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
          data-command="open"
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

/** Rendered at build time. The native tray binds these controls without
 * loading another router, application store, or player. */
export function TrayPlayer() {
  return (
    <main className="tray-player text-theme bg-theme-surface border-theme overflow-hidden rounded-2xl border p-3.5 select-none">
      <NowPlaying />
      <NothingPlaying />
    </main>
  );
}
