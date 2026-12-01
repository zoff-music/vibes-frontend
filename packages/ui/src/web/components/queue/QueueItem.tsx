import {
  classNames,
  getProviderItemUrl,
  type PlaylistItem,
} from '@vibes/shared';
import React from 'preact/compat';
import { formatPlaybackSeconds } from '../../../shared';
import { TrashIcon, VoteIcon } from '../../icons';
import { Button } from '../Button';
import { PlaylistItemArtwork } from '../PlaylistItemArtwork';
import { ProviderAttributionMark } from '../ProviderAttributionMark';
import { Tooltip } from '../Tooltip';

interface Props {
  playlistItem: PlaylistItem;
  position: number;
  onRemove?: (id: string) => void;
  onVote?: (id: string) => void;
  isAdmin?: boolean;
  isVoting?: boolean;
  providerLink?: boolean;
  density?: 'normal' | 'compact';
  active?: boolean;
}

const QueueItemComponent: React.FC<Props> = ({
  playlistItem,
  position,
  onRemove,
  onVote,
  isAdmin,
  isVoting = false,
  providerLink = true,
  density = 'normal',
  active = true,
}) => {
  const handleVote = () => {
    onVote?.(playlistItem.id);
  };

  const handleRemove = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    onRemove?.(playlistItem.id);
  };

  const providerUrl = active
    ? getProviderItemUrl(
        playlistItem.sourceType,
        playlistItem.sourceId,
        playlistItem.providerUrl,
      )
    : null;
  const voteCount = playlistItem.voteCount || 0;

  return (
    <div className="@container w-full min-w-0">
      <article
        {...(playlistItem.addedBy && {
          title: `Added by ${playlistItem.addedBy}`,
        })}
        className={classNames(
          'group relative flex w-full min-w-0 items-center rounded-2xl border border-theme bg-theme-surface transition-colors hover:border-theme-strong',
          active &&
            (density === 'compact'
              ? 'gap-2.5 py-2 pr-1 pl-2.5'
              : 'gap-3 py-2 pr-1.5 pl-3 @md:py-2.5 @md:pr-2 @md:pl-3.5'),
          !active && 'h-[calc(var(--queue-row-size)-0.5rem)]',
          !active && (density === 'compact' ? 'p-2' : 'p-3'),
        )}
      >
        {active && onVote && (
          <button
            type="button"
            onClick={handleVote}
            disabled={isVoting}
            aria-label={`Vote for ${playlistItem.title} by ${playlistItem.publisher || 'Unknown Artist'}, ${voteCount} ${voteCount === 1 ? 'vote' : 'votes'}`}
            aria-busy={isVoting}
            className="focus-visible:outline-secondary absolute inset-0 z-10 cursor-pointer rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-wait"
          />
        )}
        {active && (
          <div className="pointer-events-none flex shrink-0 items-center">
            <span className="sr-only">{position}</span>
            <PlaylistItemArtwork
              thumbnailUrl={playlistItem.thumbnailUrl}
              className={classNames(
                'shrink-0 rounded-lg border border-theme bg-theme-surface object-cover',
                density === 'compact'
                  ? 'h-11 w-11'
                  : 'h-11 w-11 @md:h-12 @md:w-12',
              )}
              fetchPriority={position <= 3 ? 'auto' : 'low'}
              loading={position <= 3 ? 'eager' : 'lazy'}
              width={56}
              height={56}
            />
          </div>
        )}

        {/* Preserve the matched text nodes as nearby controls mount/unmount. */}
        <div
          key="text"
          className="pointer-events-none min-w-0 flex-1 overflow-hidden"
        >
          <h3
            className={classNames(
              'text-theme font-body max-w-full text-left text-xs leading-snug normal-case @sm:text-sm',
              active ? 'line-clamp-2 break-words' : 'block truncate',
            )}
          >
            {playlistItem.title}
          </h3>
          <div className="text-theme-muted mt-1 flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs leading-4">
            <span className="line-clamp-1 min-w-0">
              {playlistItem.publisher || 'Unknown Artist'}
            </span>
            {active && (
              <>
                <span aria-hidden="true" className="text-theme-subtle">
                  ·
                </span>
                <span className="text-theme-muted shrink-0 tabular-nums">
                  {formatPlaybackSeconds(playlistItem.duration)}
                </span>
              </>
            )}
            {active && onVote && (
              <span
                aria-hidden="true"
                className={classNames(
                  'inline-flex shrink-0 items-center gap-1 text-teal-800 dark:text-secondary tabular-nums @sm:hidden',
                  isVoting && 'motion-safe:animate-pulse',
                )}
              >
                <span className="text-theme-subtle">·</span>
                <VoteIcon className="h-3.5 w-3.5" />
                <span>{voteCount}</span>
              </span>
            )}
          </div>
        </div>

        {active && (
          <div className="relative z-20 flex shrink-0 items-center gap-1">
            {onVote && (
              <span
                aria-hidden="true"
                className={classNames(
                  'pointer-events-none hidden h-8 min-w-11 shrink-0 items-center justify-center gap-1.5 rounded-full bg-teal-950/6 px-2.5 text-xs text-teal-800 tabular-nums @sm:inline-flex dark:bg-secondary/10 dark:text-secondary',
                  isVoting && 'motion-safe:animate-pulse',
                )}
              >
                <VoteIcon className="h-3.5 w-3.5" />
                <span>{voteCount}</span>
              </span>
            )}

            {isAdmin && (
              <Tooltip
                align="end"
                className="pointer-events-auto inline-flex"
                content="Remove"
              >
                <Button
                  onClick={handleRemove}
                  variant="destructive"
                  size="none"
                  className="min-h-9 min-w-9 p-2"
                  aria-label={`Remove ${playlistItem.title} from queue`}
                >
                  <TrashIcon className="h-4 w-4" />
                </Button>
              </Tooltip>
            )}

            <ProviderAttributionMark
              provider={playlistItem.sourceType}
              title={playlistItem.title}
              {...(providerLink && providerUrl && { href: providerUrl })}
            />
          </div>
        )}

        {playlistItem.addedBy && (
          <span className="sr-only">Added by {playlistItem.addedBy}.</span>
        )}
      </article>
    </div>
  );
};

export const QueueItem = React.memo(QueueItemComponent);
