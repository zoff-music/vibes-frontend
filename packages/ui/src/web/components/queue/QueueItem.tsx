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
          'group relative w-full min-w-0 items-center rounded-md border border-theme bg-theme-surface transition-colors hover:border-theme-strong',
          active && 'grid grid-cols-[auto_minmax(0,1fr)_auto] gap-x-3 gap-y-1',
          active && (density === 'compact' ? 'p-2' : 'p-2 @md:p-3'),
          !active && 'flex h-[calc(var(--queue-row-size)-0.5rem)]',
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
            className="focus-visible:outline-secondary absolute inset-0 z-10 cursor-pointer rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-wait"
          />
        )}
        {active && (
          <div className="pointer-events-none col-start-1 row-start-1 flex items-center justify-center gap-2 @md:gap-3">
            <span className="sr-only">{position}</span>
            <PlaylistItemArtwork
              thumbnailUrl={playlistItem.thumbnailUrl}
              className={classNames(
                'shrink-0 rounded-md border border-theme bg-theme-surface object-cover',
                density === 'compact'
                  ? 'h-10 w-10'
                  : 'h-10 w-10 @md:h-12 @md:w-12',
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
          className={classNames(
            'pointer-events-none min-w-0 overflow-hidden',
            active &&
              'col-start-2 row-span-2 row-start-1 flex min-h-18 flex-col justify-center',
            !active && 'flex-1',
          )}
        >
          <h3
            className={classNames(
              'text-theme font-body max-w-full text-left text-xs normal-case',
              active ? 'line-clamp-2 break-words' : 'block truncate',
            )}
          >
            {playlistItem.title}
          </h3>
          <p className="text-theme-muted mt-1 line-clamp-2 text-xs leading-4">
            {playlistItem.publisher || 'Unknown Artist'}
          </p>
          {active && (
            <span className="text-theme-muted mt-1.5 text-xs tabular-nums">
              {formatPlaybackSeconds(playlistItem.duration)}
            </span>
          )}
        </div>

        {active && (
          <ProviderAttributionMark
            provider={playlistItem.sourceType}
            title={playlistItem.title}
            {...(providerLink && providerUrl && { href: providerUrl })}
            className={classNames(
              'relative z-20 col-start-3 row-span-2 row-start-1 justify-self-end',
              density === 'compact'
                ? '-mr-2 @md:-mx-2 @md:-my-2'
                : '-mr-2 @md:-mx-3 @md:-my-3',
            )}
          />
        )}

        {active && (
          <div className="pointer-events-none col-start-1 row-start-2 flex shrink-0 flex-col items-center gap-1 justify-self-center">
            {onVote && (
              <span
                aria-hidden="true"
                className={classNames(
                  'text-teal-800 dark:text-secondary inline-flex h-8 min-w-10 items-center justify-center gap-1.5 text-xs tabular-nums',
                  isVoting && 'motion-safe:animate-pulse',
                )}
              >
                <VoteIcon className="h-4 w-4" />
                <span>{voteCount}</span>
              </span>
            )}

            {isAdmin && (
              <Tooltip
                align="end"
                className="pointer-events-auto relative z-20 inline-flex"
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
