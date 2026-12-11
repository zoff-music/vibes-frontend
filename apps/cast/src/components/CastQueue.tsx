import { type PlaylistItem, resolvePlaylistItemThumbnail } from '@vibes/shared';
import {
  formatPlaybackSeconds,
  getQueueRemainderLabel,
  getScreenQueueCount,
} from '@vibes/ui/shared';
import { ProviderAttributionMark, VoteIcon } from '@vibes/ui/web';
import { useEffect, useRef, useState } from 'preact/compat';

interface Props {
  playlistItems: PlaylistItem[];
}

export function CastQueue({ playlistItems }: Props) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const [visibleCount, setVisibleCount] = useState(0);

  useEffect(() => {
    const viewport = viewportRef.current;

    if (!viewport) return;

    const updateVisibleCount = () => {
      const height = viewport.getBoundingClientRect().height;
      const styles = window.getComputedStyle(viewport);
      const trackHeight =
        Number.parseFloat(
          styles.getPropertyValue('--cast-queue-track-height'),
        ) || TRACK_HEIGHT;
      setVisibleCount(
        getScreenQueueCount(height, trackHeight, playlistItems.length),
      );
    };

    updateVisibleCount();
    const resizeObserver = new ResizeObserver(updateVisibleCount);
    resizeObserver.observe(viewport);

    return () => resizeObserver.disconnect();
  }, [playlistItems.length]);

  const visiblePlaylistItems = playlistItems.slice(0, visibleCount);
  const queueRemainderLabel = getQueueRemainderLabel(
    playlistItems.length,
    visiblePlaylistItems.length,
  );

  return (
    <div
      ref={viewportRef}
      className="cast-compact:[--cast-queue-track-height:72px] flex min-h-0 flex-1 flex-col overflow-hidden [--cast-queue-track-height:88px] max-sm:[--cast-queue-track-height:64px] 2xl:[--cast-queue-track-height:120px]"
    >
      {playlistItems.length === 0 && (
        <div className="text-text-muted dark:text-dark-text-muted flex h-full items-center justify-center text-center text-lg">
          The queue is empty
        </div>
      )}
      {playlistItems.length > 0 && (
        <>
          <div className="flex shrink-0 flex-col">
            {visiblePlaylistItems.map((playlistItem, index) => (
              <div
                key={playlistItem.id}
                className="border-cast-border dark:border-cast-border-dark flex h-(--cast-queue-track-height) items-center gap-3 border-b last:border-0 max-sm:gap-2 2xl:gap-4"
              >
                <span className="text-text-muted dark:text-dark-text-muted w-4 shrink-0 text-center text-sm tabular-nums max-sm:hidden 2xl:text-lg">
                  {index + 1}
                </span>
                <img
                  src={resolvePlaylistItemThumbnail(playlistItem.thumbnailUrl)}
                  alt=""
                  decoding="async"
                  loading="lazy"
                  className="cast-compact:h-12 cast-compact:w-12 border-cast-border bg-surface dark:border-cast-border-dark dark:bg-cast-surface-dark h-14 w-14 shrink-0 rounded-lg border object-cover max-sm:h-10 max-sm:w-10 2xl:size-18"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-text dark:text-dark-text cast-compact:text-sm truncate text-base font-bold max-sm:text-sm 2xl:text-xl">
                    {playlistItem.title}
                  </p>
                  <div className="text-text-muted dark:text-dark-text-muted cast-compact:text-xs mt-1 flex min-w-0 items-center gap-1.5 text-sm max-sm:text-xs 2xl:text-base">
                    <span className="min-w-0 truncate">
                      {playlistItem.publisher || 'Unknown Artist'}
                    </span>
                    <span
                      aria-hidden="true"
                      className="text-text-muted dark:text-dark-text-muted shrink-0"
                    >
                      ·
                    </span>
                    <span className="shrink-0 tabular-nums">
                      {formatPlaybackSeconds(playlistItem.duration)}
                    </span>
                    <span
                      aria-hidden="true"
                      className="text-text-muted dark:text-dark-text-muted shrink-0"
                    >
                      ·
                    </span>
                    <ProviderAttributionMark
                      className="text-text-muted dark:text-dark-text-muted px-0 py-0"
                      provider={playlistItem.sourceType}
                      title={playlistItem.title}
                      variant="text"
                    />
                  </div>
                </div>
                <div className="dark:text-secondary flex shrink-0 items-center gap-1.5 text-cyan-800">
                  <VoteIcon className="size-4 2xl:size-5" />
                  <span className="min-w-3 text-right text-sm font-medium tabular-nums 2xl:text-lg">
                    {playlistItem.voteCount ?? 0}
                  </span>
                </div>
              </div>
            ))}
          </div>
          {queueRemainderLabel && (
            <div className="text-text-muted dark:text-dark-text-muted flex min-h-7 flex-1 items-center justify-center text-sm 2xl:text-lg">
              {queueRemainderLabel}
            </div>
          )}
        </>
      )}
    </div>
  );
}

const TRACK_HEIGHT = 88;
