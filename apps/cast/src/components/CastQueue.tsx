import { type PlaylistItem, resolvePlaylistItemThumbnail } from '@vibes/shared';
import {
  formatPlaybackSeconds,
  getQueueRemainderLabel,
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
      const trackGap =
        Number.parseFloat(styles.getPropertyValue('--cast-queue-track-gap')) ||
        TRACK_GAP;
      setVisibleCount(
        Math.max(0, Math.floor((height + trackGap) / (trackHeight + trackGap))),
      );
    };

    updateVisibleCount();
    const resizeObserver = new ResizeObserver(updateVisibleCount);
    resizeObserver.observe(viewport);

    return () => resizeObserver.disconnect();
  }, []);

  const visiblePlaylistItems = playlistItems.slice(0, visibleCount);
  const queueRemainderLabel = getQueueRemainderLabel(
    playlistItems.length,
    visiblePlaylistItems.length,
  );

  return (
    <div
      ref={viewportRef}
      className="cast-compact:[--cast-queue-track-gap:8px] cast-compact:[--cast-queue-track-height:72px] flex min-h-0 flex-1 flex-col overflow-hidden [--cast-queue-track-gap:12px] [--cast-queue-track-height:96px] max-sm:[--cast-queue-track-gap:6px] max-sm:[--cast-queue-track-height:64px]"
    >
      {playlistItems.length === 0 && (
        <div className="border-cast-border bg-surface/88 text-text-muted dark:border-cast-border-dark dark:bg-cast-surface-dark/88 dark:text-dark-text-muted flex h-full items-center justify-center rounded-2xl border text-center">
          The queue is empty
        </div>
      )}
      {visiblePlaylistItems.length > 0 && (
        <>
          <div className="flex shrink-0 flex-col gap-(--cast-queue-track-gap)">
            {visiblePlaylistItems.map((playlistItem, index) => (
              <div
                key={playlistItem.id}
                className="cast-compact:gap-3 border-cast-border bg-surface cast-compact:px-3 dark:border-cast-border-dark dark:bg-cast-surface-dark flex h-(--cast-queue-track-height) items-center gap-3.5 rounded-xl border px-3.5 max-sm:gap-2 max-sm:px-2"
              >
                <span className="text-text-subtle dark:text-dark-text-subtle w-6 shrink-0 text-center text-xs tabular-nums">
                  {index + 1}
                </span>
                <img
                  src={resolvePlaylistItemThumbnail(playlistItem.thumbnailUrl)}
                  alt=""
                  decoding="async"
                  loading="lazy"
                  className="cast-compact:h-12 cast-compact:w-12 border-cast-border bg-surface dark:border-cast-border-dark dark:bg-cast-surface-dark h-14 w-14 shrink-0 rounded-lg border object-cover max-sm:h-10 max-sm:w-10"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-text dark:text-dark-text truncate text-sm font-medium max-sm:text-xs">
                    {playlistItem.title}
                  </p>
                  <div className="text-text-muted dark:text-dark-text-muted mt-0.5 flex min-w-0 items-center gap-1.5 text-xs">
                    <span className="min-w-0 truncate">
                      {playlistItem.publisher || 'Unknown Artist'}
                    </span>
                    <span
                      aria-hidden="true"
                      className="text-text-subtle dark:text-dark-text-subtle shrink-0"
                    >
                      ·
                    </span>
                    <span className="shrink-0 tabular-nums">
                      {formatPlaybackSeconds(playlistItem.duration)}
                    </span>
                    <span
                      aria-hidden="true"
                      className="text-text-subtle dark:text-dark-text-subtle shrink-0"
                    >
                      ·
                    </span>
                    <ProviderAttributionMark
                      className="text-text-subtle dark:text-dark-text-subtle px-0 py-0"
                      provider={playlistItem.sourceType}
                      title={playlistItem.title}
                      variant="text"
                    />
                  </div>
                </div>
                <div className="border-cast-border text-text-muted dark:border-cast-border-dark dark:bg-cast-panel-dark dark:text-dark-text-muted flex shrink-0 items-center gap-1.5 rounded-lg border bg-white px-2.5 py-1">
                  <VoteIcon className="dark:text-secondary h-3.5 w-3.5 text-cyan-700" />
                  <span className="min-w-3 text-right text-xs font-medium tabular-nums">
                    {playlistItem.voteCount ?? 0}
                  </span>
                </div>
              </div>
            ))}
          </div>
          {queueRemainderLabel && (
            <div className="text-text-muted dark:text-dark-text-muted flex min-h-7 flex-1 items-center justify-center text-xs">
              {queueRemainderLabel}
            </div>
          )}
        </>
      )}
    </div>
  );
}

const TRACK_GAP = 12;

const TRACK_HEIGHT = 96;
