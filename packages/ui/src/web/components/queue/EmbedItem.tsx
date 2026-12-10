import type { PlaylistItem } from '@vibes/models';
import { resolvePlaylistItemThumbnail } from '@vibes/shared';
import { formatPlaybackSeconds, getProviderDisplayName } from '../../../shared';
import { VoteIcon } from '../../icons';
import { Button } from '../Button';

interface Props {
  playlistItem: PlaylistItem;
  votingEnabled: boolean;
  onVote: (playlistItemId: string) => void;
}

export function EmbedQueuePlaylistItem({
  playlistItem,
  votingEnabled,
  onVote,
}: Props) {
  const voteCount = playlistItem.voteCount ?? 0;
  const content = (
    <>
      <img
        src={resolvePlaylistItemThumbnail(playlistItem.thumbnailUrl, true)}
        alt=""
        className="h-11 w-11 shrink-0 rounded-lg object-cover"
        decoding="async"
        fetchPriority="low"
        loading="lazy"
      />
      <span className="min-w-0 flex-1 text-left">
        <span className="text-theme block truncate text-xs">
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
          <span className="text-2xs text-theme-subtle shrink-0 leading-none font-normal whitespace-nowrap">
            {getProviderDisplayName(playlistItem.sourceType)}
          </span>
        </span>
      </span>
      <span className="border-theme bg-theme text-theme-muted relative flex shrink-0 items-center gap-1 rounded-lg border px-2 py-1 text-xs tabular-nums">
        <VoteIcon
          aria-hidden="true"
          className="dark:text-secondary h-3.5 w-3.5 text-cyan-700"
        />
        {voteCount}
        <span className="sr-only"> votes</span>
      </span>
    </>
  );

  if (!votingEnabled) {
    return (
      <div className="border-theme bg-theme flex items-center gap-3 rounded-xl border p-2.5">
        {content}
      </div>
    );
  }

  return (
    <Button
      variant="tertiary"
      size="none"
      shape="rounded"
      className="bg-theme hover:bg-theme-elevated w-full justify-start gap-3 p-2.5 text-left"
      onClick={() => onVote(playlistItem.id)}
      aria-label={`Vote for ${playlistItem.title} by ${playlistItem.publisher || 'Unknown Artist'}, ${voteCount} ${voteCount === 1 ? 'vote' : 'votes'}`}
      title={`Vote for ${playlistItem.title} (${voteCount} votes)`}
    >
      {content}
    </Button>
  );
}
