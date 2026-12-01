import {
  classNames,
  getProviderItemUrl,
  type PlaylistItem,
} from '@vibes/shared';
import { domAnimation, LazyMotion, m as motion } from 'framer-motion';
import React from 'preact/compat';
import { formatPlaybackSeconds, getProviderDisplayName } from '../../../shared';
import { TrashIcon, VoteIcon } from '../../icons';
import { Button } from '../Button';
import { PlaylistItemArtwork } from '../PlaylistItemArtwork';
import { ProviderIcon } from '../ProviderIcon';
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
    <article
      {...(playlistItem.addedBy && {
        title: `Added by ${playlistItem.addedBy}`,
      })}
      className={classNames(
        'group relative flex w-full min-w-0 items-center gap-2.5 rounded-2xl border border-theme bg-theme-surface transition-colors hover:border-theme-strong sm:gap-3',
        density === 'compact' ? 'p-2' : 'p-3',
        !active && 'h-[calc(var(--queue-row-size)-0.5rem)]',
      )}
    >
      {active && (
        <div className="hidden w-5 shrink-0 text-center min-[22.5rem]:block sm:w-6">
          <span className="text-theme-muted text-xs">{position}</span>
        </div>
      )}

      {active && (
        <PlaylistItemArtwork
          thumbnailUrl={playlistItem.thumbnailUrl}
          className={classNames(
            'shrink-0 rounded-xl border border-theme bg-theme-surface object-cover',
            density === 'compact'
              ? 'h-10 w-10'
              : 'h-10 w-10 min-[22.5rem]:h-12 min-[22.5rem]:w-12 sm:h-14 sm:w-14',
          )}
          fetchPriority={position <= 3 ? 'auto' : 'low'}
          loading={position <= 3 ? 'eager' : 'lazy'}
          width={56}
          height={56}
        />
      )}

      {/* Preserve the matched text nodes as nearby controls mount/unmount. */}
      <div key="text" className="min-w-0 flex-1 overflow-hidden">
        <h3 className="text-theme block max-w-full truncate text-left text-xs">
          {playlistItem.title}
        </h3>
        <div className="text-theme-muted mt-1 flex min-h-7 min-w-0 items-center gap-2 overflow-hidden text-xs">
          {active && providerUrl && providerLink && (
            <Tooltip
              align="start"
              className="inline-flex shrink-0"
              content={`Open on ${getProviderDisplayName(playlistItem.sourceType)}`}
            >
              <a
                href={providerUrl}
                target="_blank"
                rel="noreferrer"
                className="text-theme hover:bg-theme focus:ring-secondary/40 -mx-0.5 inline-flex min-h-7 cursor-pointer items-center justify-center rounded-md px-0.5 transition-colors focus:ring-2 focus:outline-hidden"
                aria-label={`Open ${playlistItem.title} on ${getProviderDisplayName(playlistItem.sourceType)}`}
              >
                <ProviderIcon
                  className="h-6 w-9"
                  provider={playlistItem.sourceType}
                />
              </a>
            </Tooltip>
          )}
          {active && (!providerUrl || !providerLink) && (
            <ProviderIcon
              className="text-theme h-6 w-9"
              provider={playlistItem.sourceType}
              role="img"
              aria-hidden="false"
              aria-label={getProviderDisplayName(playlistItem.sourceType)}
            />
          )}
          <span className="min-w-0 truncate">
            {playlistItem.publisher || 'Unknown Artist'}
          </span>
          {active && (
            <span aria-hidden="true" className="text-theme-subtle">
              •
            </span>
          )}
          {active && (
            <span className="text-theme-muted shrink-0 text-xs tabular-nums">
              {formatPlaybackSeconds(playlistItem.duration)}
            </span>
          )}
        </div>
      </div>

      {active && (
        <div className="ml-auto flex shrink-0 items-center gap-1.5">
          {onVote && (
            <Tooltip
              align="end"
              className="inline-flex"
              content="Vote this song up"
            >
              <LazyMotion features={domAnimation}>
                <motion.div whileTap={{ scale: 0.92 }}>
                  <Button
                    onClick={handleVote}
                    disabled={isVoting}
                    variant="tertiary"
                    size="none"
                    className="hover:bg-secondary/10 h-11 min-w-11 shrink-0 gap-1.5 px-2.5 leading-none tracking-normal sm:h-9 sm:min-w-14 sm:gap-2 sm:px-3"
                    aria-label={`Vote for ${playlistItem.title} by ${playlistItem.publisher || 'Unknown Artist'}, ${voteCount} ${voteCount === 1 ? 'vote' : 'votes'}`}
                    aria-busy={isVoting}
                  >
                    <motion.span
                      className="inline-flex shrink-0 items-center justify-center"
                      animate={
                        isVoting
                          ? { rotate: [0, -14, 14, 0], scale: [1, 1.2, 1] }
                          : { rotate: 0, scale: 1 }
                      }
                      transition={{ duration: 0.4 }}
                    >
                      <VoteIcon className="text-secondary h-4 w-4" />
                    </motion.span>
                    <motion.span
                      key={voteCount}
                      initial={false}
                      animate={{ scale: 1 }}
                      className="text-secondary inline-flex min-w-3 items-center justify-center tabular-nums"
                    >
                      {voteCount}
                    </motion.span>
                  </Button>
                </motion.div>
              </LazyMotion>
            </Tooltip>
          )}

          {isAdmin && (
            <Tooltip align="end" className="inline-flex" content="Remove">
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
  );
};

export const QueueItem = React.memo(QueueItemComponent);
