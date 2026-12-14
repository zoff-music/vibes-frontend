import {
  classNames,
  getProviderItemUrl,
  type PlaylistItem,
} from '@vibes/shared';
import React from 'preact/compat';
import { formatPlaybackSeconds } from '../../../shared';
import { TrashIcon, VoteIcon } from '../../icons';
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
        data-playlist-item=""
        {...(playlistItem.addedBy && {
          title: `Added by ${playlistItem.addedBy}`,
        })}
        className={classNames(
          'group relative flex w-full min-w-0 items-center border border-theme-strong border-x-transparent border-t-transparent bg-transparent transition-colors hover:rounded-xl hover:border-theme-strong hover:bg-theme-surface focus-within:rounded-xl focus-within:border-theme-strong focus-within:bg-theme-surface',
          active &&
            (density === 'compact'
              ? 'gap-2.5 py-2 pr-2 pl-2.5'
              : 'gap-3 py-2 pr-2.5 pl-3 @md:pr-3 @md:pl-3.5'),
          !active && (density === 'compact' ? 'p-2' : 'p-3'),
        )}
      >
        {active && onVote && (
          <button
            type="button"
            data-playlist-action=""
            onClick={handleVote}
            disabled={isVoting}
            aria-label={`Vote for ${playlistItem.title} by ${playlistItem.publisher || 'Unknown Artist'}, ${voteCount} ${voteCount === 1 ? 'vote' : 'votes'}`}
            aria-busy={isVoting}
            className="focus-visible:outline-secondary absolute inset-0 z-10 cursor-pointer rounded-xl focus-visible:outline-2 focus-visible:-outline-offset-2 disabled:cursor-wait"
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
              providerLink && providerUrl && 'min-h-5',
            )}
          >
            {playlistItem.title}
          </h3>
          <div
            className={classNames(
              'text-theme-muted flex min-w-0 items-center gap-x-1.5 text-xs leading-4',
              providerLink && providerUrl ? 'mt-1.5' : 'mt-1',
            )}
          >
            <span className="min-w-0 truncate">
              {playlistItem.publisher || 'Unknown Artist'}
            </span>
            {active && (
              <>
                <span aria-hidden="true" className="text-theme-subtle shrink-0">
                  ·
                </span>
                <span className="text-theme-muted shrink-0 tabular-nums">
                  {formatPlaybackSeconds(playlistItem.duration)}
                </span>
                <span aria-hidden="true" className="text-theme-subtle shrink-0">
                  ·
                </span>
                <ProviderAttributionMark
                  className="pointer-events-auto relative z-20 shrink-0 px-0 py-0"
                  provider={playlistItem.sourceType}
                  title={playlistItem.title}
                  variant="text"
                  {...(providerLink && providerUrl && { href: providerUrl })}
                />
              </>
            )}
          </div>
        </div>

        {active && (
          <div className="pointer-events-none relative z-20 flex shrink-0 items-center gap-1">
            {isAdmin && (
              <Tooltip
                align="end"
                className="pointer-events-auto inline-flex group-focus-within:opacity-100 group-hover:opacity-100 [@media(hover:hover)_and_(pointer:fine)]:opacity-0"
                content="Remove"
              >
                <button
                  type="button"
                  onClick={handleRemove}
                  className="text-theme-muted focus-visible:outline-secondary inline-flex min-h-9 min-w-9 items-center justify-center rounded-lg p-2 hover:text-red-600 focus-visible:outline-2 focus-visible:outline-offset-2 dark:hover:text-red-400"
                  aria-label={`Remove ${playlistItem.title} from queue`}
                >
                  <TrashIcon className="h-4 w-4" />
                </button>
              </Tooltip>
            )}

            {onVote && (
              <span
                aria-hidden="true"
                className={classNames(
                  'pointer-events-none inline-flex h-8 min-w-9 shrink-0 items-center justify-center gap-1.5 px-1 text-xs text-teal-800 tabular-nums dark:text-secondary',
                  isVoting && 'motion-safe:animate-pulse',
                )}
              >
                <VoteIcon className="h-3.5 w-3.5" />
                <span>{voteCount}</span>
              </span>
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
