import type { PlaylistItem } from '@vibes/models';
import {
  classNames,
  playlistItemWebpThumbnail,
  resolvePlaylistItemThumbnail,
} from '@vibes/shared';
import { useEffect, useRef, useState } from 'preact/compat';
import { formatPlaybackSeconds, getProviderDisplayName } from '../../../shared';
import { VoteIcon } from '../../icons';
import { Button } from '../Button';

interface Props {
  playlistItem: PlaylistItem;
  position?: number;
  onVote?: (playlistItemId: string) => void;
}

export function EmbedQueuePlaylistItem({
  playlistItem,
  position = 1,
  onVote,
}: Props) {
  const image = useRef<HTMLImageElement>(null);
  const [visible, setVisible] = useState(position === 1);
  // Native lazy loading reaches well past a short iframe's scroll container.
  useEffect(() => {
    if (visible || !image.current) return;
    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) setVisible(true);
    });
    observer.observe(image.current);
    return () => observer.disconnect();
  }, [visible]);
  const fallback = resolvePlaylistItemThumbnail(
    playlistItem.thumbnailUrl,
    true,
  );
  const thumbnail =
    playlistItemWebpThumbnail(fallback)?.replace(
      '/mqdefault.webp',
      '/default.webp',
    ) ?? fallback;
  const voteCount = playlistItem.voteCount ?? 0;
  const rowClass =
    'flex w-full min-w-0 items-center gap-2.5 border-transparent! bg-theme-surface px-2 py-2 text-left';
  const voteLabel = `${voteCount} ${voteCount === 1 ? 'vote' : 'votes'}`;
  const content = (
    <>
      <img
        ref={image}
        {...(visible && { src: thumbnail })}
        onError={({ currentTarget }) => {
          if (currentTarget.getAttribute('src') !== fallback)
            currentTarget.src = fallback;
        }}
        alt=""
        className="h-11 w-11 shrink-0 rounded-lg object-cover"
        decoding="async"
        fetchPriority="low"
        loading="lazy"
      />
      <span className="min-w-0 flex-1 text-left">
        <span className="text-theme block truncate text-sm font-medium">
          {playlistItem.title}
        </span>
        <span className="text-theme-muted mt-0.5 flex min-w-0 items-center gap-1 text-xs">
          <span className="min-w-0 truncate">
            {playlistItem.publisher || 'Unknown artist'}
          </span>
          <span aria-hidden="true" className="text-theme-subtle shrink-0">
            ·
          </span>
          <span className="shrink-0 tabular-nums">
            {formatPlaybackSeconds(playlistItem.duration)}
          </span>
          <span aria-hidden="true" className="text-theme-subtle shrink-0">
            ·
          </span>
          <span className="text-theme-muted shrink-0 whitespace-nowrap">
            {getProviderDisplayName(playlistItem.sourceType)}
          </span>
        </span>
      </span>
      <span
        className={classNames(
          'relative flex min-w-10 shrink-0 items-center justify-center gap-1.5 rounded-full px-2 py-1.5 text-xs tabular-nums',
          onVote
            ? 'bg-secondary/10 text-cyan-800 dark:text-secondary'
            : 'text-theme-muted',
        )}
      >
        <VoteIcon aria-hidden="true" className="size-3.5" />
        {voteCount}
        <span className="sr-only">{voteCount === 1 ? ' vote' : ' votes'}</span>
      </span>
    </>
  );

  if (!onVote) {
    return (
      <div className={classNames(rowClass, 'rounded-xl border')}>{content}</div>
    );
  }

  return (
    <Button
      variant="tertiary"
      size="none"
      shape="rounded"
      className={classNames(
        rowClass,
        'hover:bg-theme-elevated focus-visible:ring-inset focus-visible:ring-offset-0!',
      )}
      onClick={() => onVote(playlistItem.id)}
      aria-label={`Vote for ${playlistItem.title} by ${playlistItem.publisher || 'Unknown artist'}, ${voteLabel}`}
      title={`Vote for ${playlistItem.title} (${voteLabel})`}
    >
      {content}
    </Button>
  );
}
