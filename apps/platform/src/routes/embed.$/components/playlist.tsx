import type { PlaylistItem } from '@vibes/models';
import { usePageVisibility } from '@vibes/shared';
import {
  EmbedQueuePlaylistItem,
  QueueRows,
  useProgressiveList,
} from '@vibes/ui/web';
import { useMemo } from 'preact/compat';

interface Props {
  playlistItems: PlaylistItem[];
  votingEnabled: boolean;
  onVote: (playlistItemId: string) => void;
}

export function EmbedPlaylist({ playlistItems, votingEnabled, onVote }: Props) {
  const [visibleCount, sentinelRef] = useProgressiveList(playlistItems.length);
  const visiblePlaylistItems = useMemo(
    () => playlistItems.slice(0, visibleCount),
    [playlistItems, visibleCount],
  );
  const pageVisible = usePageVisibility();
  const reducedMotion =
    typeof matchMedia !== 'undefined' &&
    matchMedia('(prefers-reduced-motion: reduce)').matches;

  return (
    <section className="bg-theme-surface flex h-full min-h-0 min-w-0 flex-col rounded-xl px-1.5 pb-1.5">
      <div className="border-theme flex min-h-11 shrink-0 items-center justify-between gap-2 border-b px-2">
        <h2 className="text-theme font-sans text-sm font-semibold tracking-normal normal-case">
          Up next
          <span className="text-theme-subtle ml-1.5 font-normal tabular-nums">
            · {playlistItems.length}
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
            items={visiblePlaylistItems}
            range={{ start: 0, end: visibleCount }}
            instant={!pageVisible || reducedMotion}
            {...(votingEnabled && { onVote })}
          />
        </ol>
        {visibleCount < playlistItems.length && (
          <div aria-hidden="true" className="h-10" ref={sentinelRef} />
        )}
        {playlistItems.length === 0 && (
          <div className="text-theme-muted p-6 text-center text-sm">
            The queue is empty
          </div>
        )}
      </div>
    </section>
  );
}
