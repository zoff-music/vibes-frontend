import type { PlaylistItem } from '@vibes/models';
import { EmbedQueuePlaylistItem, QueueRows } from '@vibes/ui/web';
import { useEffect, useRef } from 'preact/compat';
import type { useEmbedQueue } from '../hooks/use-embed-queue';

interface Props {
  queue: ReturnType<typeof useEmbedQueue>;
  playlistItems: PlaylistItem[];
  votingEnabled: boolean;
  onVote: (playlistItemId: string) => void;
}

export function EmbedPlaylist({
  queue,
  playlistItems,
  votingEnabled,
  onVote,
}: Props) {
  const sentinelRef = useRef<HTMLButtonElement>(null);
  const { failed, loadMore, refresh, total } = queue;
  const hasMore = playlistItems.length < total;
  const pageVisible = queue.visible;
  useEffect(() => {
    const target = sentinelRef.current;
    if (
      !target ||
      !pageVisible ||
      !hasMore ||
      failed ||
      typeof IntersectionObserver === 'undefined'
    )
      return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) loadMore();
      },
      { rootMargin: '60px 0px' },
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [pageVisible, hasMore, failed, loadMore]);
  const reducedMotion =
    typeof matchMedia !== 'undefined' &&
    matchMedia('(prefers-reduced-motion: reduce)').matches;

  return (
    <section className="bg-theme-surface flex h-full min-h-0 min-w-0 flex-col rounded-xl px-1.5 pb-1.5">
      <div className="border-theme flex min-h-11 shrink-0 items-center justify-between gap-2 border-b px-2">
        <h2 className="text-theme font-sans text-sm font-semibold tracking-normal normal-case">
          Up next
          <span className="text-theme-subtle ml-1.5 font-normal tabular-nums">
            · {total}
          </span>
        </h2>
        {votingEnabled && playlistItems.length > 0 && (
          <span className="text-theme-muted text-xs">Tap to vote</span>
        )}
      </div>
      <div
        className="relative min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-none pr-0.5"
        data-embed-scroll
      >
        <ol aria-label="Up next" className="divide-y divide-(--theme-border)">
          <QueueRows
            key={String(pageVisible)}
            Item={EmbedQueuePlaylistItem}
            rowClassName="min-w-0"
            items={playlistItems}
            range={{ start: 0, end: playlistItems.length }}
            instant={!pageVisible || reducedMotion}
            {...(votingEnabled && { onVote })}
          />
        </ol>
        {(hasMore || failed) && (
          <button
            type="button"
            className="text-theme-muted focus-visible:ring-primary h-10 w-full rounded-lg text-sm hover:underline focus-visible:ring-2 focus-visible:ring-inset"
            ref={sentinelRef}
            onClick={failed ? refresh : loadMore}
          >
            {failed ? 'Retry loading queue' : 'Load more'}
          </button>
        )}
        {total === 0 && !failed && (
          <div className="text-theme-muted p-6 text-center text-sm">
            The queue is empty
          </div>
        )}
      </div>
    </section>
  );
}
