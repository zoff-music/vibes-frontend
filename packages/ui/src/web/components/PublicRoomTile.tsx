import { Link } from '@kasperrt/smolter/preact';
import type { PublicRoomV3 } from '@vibes/models';
import { classNames } from '@vibes/shared';
import type { MouseEvent, ReactNode } from 'preact/compat';
import { formatRoomQueueCount, getRoomLabels } from '../../shared/room';
import { ChevronRightIcon, PlayIcon } from '../icons';
import { PlaylistItemArtwork } from './PlaylistItemArtwork';

const heartOutlinePath =
  'M4 3h6v2h4V3h6v2h2v7h-2v2h-2v2h-2v2h-2v2h-4v-2H8v-2H6v-2H4v-2H2V5h2zM5 5v2H4v4h2v2h2v2h2v2h4v-2h2v-2h2v-2h2V7h-1V5h-4v2H9V5z';
const heartFilledPath =
  'M4 3h6v2h4V3h6v2h2v7h-2v2h-2v2h-2v2h-2v2h-4v-2H8v-2H6v-2H4v-2H2V5h2z';

interface PublicRoomTileProps {
  room: Pick<PublicRoomV3, 'id' | 'name' | 'roomType'> &
    Partial<
      Pick<
        PublicRoomV3,
        | 'listenerCount'
        | 'playlistItemCount'
        | 'isPlaying'
        | 'currentPlaylistItem'
      >
    >;
  detailsPlaceholder?: string;
  onJoin?: (roomId: string) => void;
  onJoinIntent?: () => void;
  prefetch?: 'intent' | 'viewport';
  priorityArtwork?: boolean;
  favourite?: boolean;
  onToggleFavourite?: () => void;
  adminBadge?: boolean;
  variant?: 'card' | 'row' | 'featured';
  previewControl?: ReactNode;
  onPreview?: () => void;
}

export function PublicRoomTile({
  room,
  onJoin,
  onJoinIntent,
  prefetch = 'intent',
  priorityArtwork = false,
  detailsPlaceholder = 'Loading room details…',
  favourite = false,
  onToggleFavourite,
  adminBadge = false,
  variant = 'card',
  previewControl,
  onPreview,
}: PublicRoomTileProps) {
  const row = variant === 'row';
  const featured = variant === 'featured';
  const { playlistItemCount } = room;
  const hasDetails =
    room.listenerCount !== undefined && playlistItemCount !== undefined;
  const isWatch = room.roomType === 'WATCH';
  const isLive = (room.listenerCount ?? 0) > 0;
  const labels = getRoomLabels(room.roomType);
  const currentItem = room.currentPlaylistItem ?? null;
  const typeLabel = isWatch ? 'Watch' : 'Music';
  const nowPlayingSubtitle = currentItem
    ? currentItem.publisher
      ? `${currentItem.title} · ${currentItem.publisher}`
      : currentItem.title
    : null;

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (
      !onJoin ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }

    event.preventDefault();
    onJoin(room.id);
  };

  return (
    <div
      className={classNames(
        'group relative flex h-full w-full min-w-0 items-center rounded-xl transition-colors',
        row && 'hover:bg-theme-hover focus-within:bg-theme-hover min-h-16',
        !row &&
          'border-theme bg-theme-surface hover:border-theme-strong hover:bg-theme-elevated border',
      )}
    >
      <Link
        to={`/${encodeURIComponent(room.id)}`}
        prefetch={prefetch}
        {...(onJoinIntent && {
          onPointerEnter: onJoinIntent,
          onFocus: onJoinIntent,
        })}
        onClick={handleClick}
        onKeyDown={(event) => {
          if (event.key !== ' ' || !onPreview) return;
          event.preventDefault();
          onPreview();
        }}
        className={classNames(
          'focus-visible:ring-secondary flex h-full min-w-0 flex-1 rounded-xl text-left focus-visible:ring-2 focus-visible:outline-none',
          featured &&
            'flex-col overflow-hidden focus-visible:ring-offset-2 focus-visible:ring-offset-theme',
          row && 'items-center gap-3 p-2',
          variant === 'card' && 'items-center gap-3.5 p-3',
        )}
      >
        <span
          className={classNames(
            'relative flex shrink-0 items-center justify-center overflow-hidden',
            featured &&
              'aspect-[2/1] w-full rounded-t-xl [&_picture]:size-full',
            row && 'size-13 rounded-lg',
            variant === 'card' && 'size-14 rounded-lg',
            isWatch
              ? 'bg-secondary/10 text-cyan-800 dark:text-secondary'
              : 'bg-primary/10 text-pink-700 dark:text-primary-light',
          )}
        >
          {currentItem?.thumbnailUrl && (
            <PlaylistItemArtwork
              thumbnailUrl={currentItem.thumbnailUrl}
              width={featured ? 400 : 56}
              height={featured ? 200 : 56}
              loading={priorityArtwork ? 'eager' : 'lazy'}
              fetchPriority={priorityArtwork ? 'high' : 'auto'}
              className={classNames(
                'object-cover transition-transform duration-200 motion-safe:group-hover:scale-105',
                featured ? 'size-full' : 'size-14',
              )}
            />
          )}
          {!currentItem?.thumbnailUrl && (
            <PlayIcon aria-hidden="true" className="size-5 opacity-75" />
          )}
          {featured && isLive && (
            <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-full bg-black/80 px-2.5 py-1 text-xs text-white tabular-nums">
              <span
                aria-hidden="true"
                className="bg-secondary size-1.5 rounded-full"
              />
              {room.listenerCount} {labels.activity}
            </span>
          )}
        </span>

        <span className={classNames('min-w-0 flex-1', featured && 'p-3 pr-14')}>
          <span className="flex items-center gap-1.5">
            <span className="text-theme truncate text-sm font-bold">
              {room.name}
            </span>
            {adminBadge && (
              <span className="text-theme-muted shrink-0 text-xs">Admin</span>
            )}
          </span>
          {nowPlayingSubtitle && (
            <span
              className="text-theme-muted mt-0.5 block truncate text-xs"
              title={nowPlayingSubtitle}
            >
              {nowPlayingSubtitle}
            </span>
          )}
          {featured && !nowPlayingSubtitle && (
            <span className="text-theme-muted mt-0.5 block text-xs">
              Nothing playing
            </span>
          )}
          <span className="text-theme-muted mt-1 flex items-center gap-1.5 text-xs tabular-nums">
            {hasDetails && (
              <>
                {!featured && isLive && (
                  <span
                    aria-hidden="true"
                    className="bg-secondary size-1.5 shrink-0 rounded-full"
                  />
                )}
                <span className="truncate">
                  {!featured && isLive && (
                    <>
                      {room.listenerCount} {labels.activity}
                    </>
                  )}
                  {(featured || !isLive) && (
                    <span
                      className={
                        isWatch
                          ? 'dark:text-secondary text-cyan-800'
                          : 'dark:text-primary-light text-pink-700'
                      }
                    >
                      {typeLabel}
                    </span>
                  )}
                  {' · '}
                  {formatRoomQueueCount(room.roomType, playlistItemCount)}
                </span>
              </>
            )}
            {!hasDetails && !row && detailsPlaceholder}
            {!hasDetails && row && `${typeLabel} room`}
          </span>
        </span>

        {!onToggleFavourite && variant === 'card' && (
          <ChevronRightIcon
            aria-hidden="true"
            className="text-theme-subtle group-hover:text-theme size-4 shrink-0"
          />
        )}
      </Link>
      {previewControl}

      {onToggleFavourite && (
        <button
          type="button"
          aria-label={
            favourite
              ? `Remove ${room.name} from favourites`
              : `Add ${room.name} to favourites`
          }
          aria-pressed={favourite}
          title={favourite ? 'Remove from favourites' : 'Add to favourites'}
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            onToggleFavourite();
          }}
          className={classNames(
            'inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary',
            featured ? 'absolute right-1 bottom-5' : 'mr-1',
            favourite
              ? 'text-pink-700 hover:bg-theme-hover dark:text-primary-light'
              : 'text-theme-subtle hover:bg-theme-hover hover:text-theme',
          )}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="currentColor"
            fillRule="evenodd"
            className="size-4"
          >
            <path d={favourite ? heartFilledPath : heartOutlinePath} />
          </svg>
        </button>
      )}
    </div>
  );
}
