import type { PlaylistItem } from '@vibes/models';
import { classNames, getProviderItemUrl } from '@vibes/shared';
import {
  CloseIcon,
  PauseIcon,
  PlayIcon,
  ProviderAttributionMark,
  SkipIcon,
} from '@vibes/ui/web';
import { desktopBridge, desktopShortcut } from '../../utils/desktopBridge';
import { focusRing } from './desktopStyles';

interface FloatingPlayerBarProps {
  roomName: string;
  currentPlaylistItem: PlaylistItem | null;
  isPlaying: boolean;
  canPlay: boolean;
  canSkip: boolean;
  isSkipping: boolean;
  onPlay: () => void;
  onPause: () => void;
  onSkip: () => void;
}

const barButton = classNames(
  'inline-flex size-7 shrink-0 items-center justify-center rounded-md text-white/75 transition-colors hover:bg-white/12 hover:text-white disabled:pointer-events-none disabled:opacity-35',
  focusRing,
);

/**
 * Control strip under the video in the floating player window. It is the
 * window's drag handle and never covers the provider's own controls.
 */
export function FloatingPlayerBar({
  roomName,
  currentPlaylistItem,
  isPlaying,
  canPlay,
  canSkip,
  isSkipping,
  onPlay,
  onPause,
  onSkip,
}: FloatingPlayerBarProps) {
  const providerUrl = currentPlaylistItem
    ? getProviderItemUrl(
        currentPlaylistItem.sourceType,
        currentPlaylistItem.sourceId,
        currentPlaylistItem.providerUrl,
      )
    : null;

  return (
    <div className="desktop-drag bg-night flex h-11 shrink-0 items-center gap-1.5 border-t border-white/10 pr-1.5 pl-2.5 text-white">
      <button
        type="button"
        onClick={isPlaying ? onPause : onPlay}
        disabled={!canPlay}
        aria-label={isPlaying ? 'Pause' : 'Play'}
        title={isPlaying ? 'Pause (Space)' : 'Play (Space)'}
        className={barButton}
      >
        {isPlaying && <PauseIcon className="size-3.5 fill-current" />}
        {!isPlaying && <PlayIcon className="ml-0.5 size-3.5 fill-current" />}
      </button>
      <button
        type="button"
        onClick={onSkip}
        disabled={!canSkip || isSkipping}
        aria-label="Next"
        title={`Next (${desktopShortcut('⌘→')})`}
        className={barButton}
      >
        <SkipIcon className="size-3.5" />
      </button>
      <div className="min-w-0 flex-1 px-1 leading-tight">
        <p className="truncate text-xs font-medium">
          {currentPlaylistItem?.title ?? 'Nothing playing'}
        </p>
        <p className="text-caption truncate text-white/55">{roomName}</p>
      </div>
      {currentPlaylistItem && (
        <span className="shrink-0">
          <ProviderAttributionMark
            provider={currentPlaylistItem.sourceType}
            title={currentPlaylistItem.title}
            {...(providerUrl && { href: providerUrl })}
          />
        </span>
      )}
      <button
        type="button"
        onClick={() => void desktopBridge()?.floating('return')}
        aria-label={`Back to ${roomName} in Zoff`}
        title="Back to Zoff"
        className={barButton}
      >
        <svg
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
          className="size-3.5"
        >
          <rect x="1.75" y="2.75" width="12.5" height="10.5" rx="1.75" />
          <path d="M9.5 10.5 5.5 6.5M5.5 9.5v-3h3" />
        </svg>
      </button>
      <button
        type="button"
        onClick={() => void desktopBridge()?.floating('close')}
        aria-label="Close player"
        title="Close (stops playback)"
        className={barButton}
      >
        <CloseIcon className="size-3.5" />
      </button>
    </div>
  );
}
