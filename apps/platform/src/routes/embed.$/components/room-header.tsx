import type { RoomV2 } from '@vibes/models';
import { classNames, useRoomStore } from '@vibes/shared';
import {
  Button,
  ExternalLinkIcon,
  ListenerCount,
  PauseIcon,
  PlayIcon,
  ResetIcon,
  SkipIcon,
} from '@vibes/ui/web';
import logoUrl from '@vibes/ui/web/assets/logo-header-48.webp?no-inline';

interface Props {
  canControlPlayback: boolean;
  canSkip: boolean;
  isPlaying: boolean;
  showPlaybackControls: boolean;
  onReset: () => void;
  onPlayPause: () => void;
  onSkip: () => void;
  room: RoomV2;
  roomId: string;
  showReset: boolean;
  showSkip: boolean;
}

export function EmbedRoomHeader({
  canControlPlayback,
  canSkip,
  isPlaying,
  showPlaybackControls,
  onReset,
  onPlayPause,
  onSkip,
  room,
  roomId,
  showReset,
  showSkip,
}: Props) {
  const roomUrl = `/${encodeURIComponent(roomId)}`;
  const usersCount = useRoomStore((state) => state.usersCount);
  const isWatch = room.roomType === 'WATCH';

  return (
    <header className="border-theme bg-theme-surface flex h-14 shrink-0 items-center justify-between gap-1 border-b px-2 sm:gap-2 sm:px-3 [@media(height<26rem)]:h-11">
      <div className="flex min-w-0 items-center gap-2">
        <h1 className="text-theme min-w-0 truncate font-sans text-base font-semibold tracking-normal normal-case">
          {room.name}
        </h1>
        <span
          className={classNames(
            'hidden shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium sm:inline-flex',
            isWatch
              ? 'bg-secondary/15 text-cyan-800 dark:text-secondary'
              : 'bg-primary/15 text-pink-800 dark:text-primary-light',
          )}
        >
          {isWatch ? 'Watch' : 'Music'}
        </span>
        {showReset && (
          <Button
            onClick={onReset}
            title="Reset playback"
            aria-label="Reset playback"
            variant="ghost"
            size="icon"
            className="size-10"
          >
            <ResetIcon className="h-4 w-4" />
          </Button>
        )}
      </div>
      <div className="flex shrink-0 items-center gap-0.5 sm:gap-1.5">
        <ListenerCount
          count={usersCount}
          roomType={room.roomType}
          variant="inline"
          className={classNames(
            'mr-1',
            showPlaybackControls && 'max-[360px]:sr-only',
          )}
        />
        {showPlaybackControls && (
          <Button
            disabled={!canControlPlayback}
            onClick={onPlayPause}
            title={
              canControlPlayback
                ? isPlaying
                  ? 'Pause'
                  : 'Play'
                : 'Nothing is playing'
            }
            aria-label={
              canControlPlayback
                ? isPlaying
                  ? 'Pause'
                  : 'Play'
                : 'Nothing is playing'
            }
            variant="ghost"
            size="icon"
            className="size-10"
          >
            {isPlaying && <PauseIcon className="h-4 w-4" />}
            {!isPlaying && <PlayIcon className="h-4 w-4" />}
          </Button>
        )}
        {showSkip && (
          <Button
            disabled={!canSkip}
            onClick={onSkip}
            title={canSkip ? 'Skip' : 'Skipping is unavailable'}
            aria-label={canSkip ? 'Skip' : 'Skipping is unavailable'}
            variant="ghost"
            size="icon"
            className="size-10"
          >
            <SkipIcon className="h-4 w-4" />
          </Button>
        )}
        <a
          href={roomUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="border-theme bg-theme text-theme-muted hover:border-theme-strong hover:bg-theme-hover hover:text-theme focus-visible:ring-secondary inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-2 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none"
          title="Open room on Zoff in a new tab"
          aria-label="Open room on Zoff in a new tab"
        >
          <img
            className="size-5 rounded-full max-[360px]:hidden"
            src={logoUrl}
            alt=""
            width={20}
            height={20}
          />
          <ExternalLinkIcon className="h-3.5 w-3.5" />
        </a>
      </div>
    </header>
  );
}
