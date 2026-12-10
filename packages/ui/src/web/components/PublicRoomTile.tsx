import { Link } from '@kasperrt/smolter/preact';
import type { PublicRoomV3 } from '@vibes/models';
import { classNames } from '@vibes/shared';
import type { MouseEvent } from 'preact/compat';
import { getRoomLabels } from '../../shared/room';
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
  favourite?: boolean;
  onToggleFavourite?: () => void;
  adminBadge?: boolean;
}

export function PublicRoomTile({
  room,
  onJoin,
  detailsPlaceholder = 'Loading room details…',
  favourite = false,
  onToggleFavourite,
  adminBadge = false,
}: PublicRoomTileProps) {
  const hasDetails =
    room.listenerCount !== undefined && room.playlistItemCount !== undefined;
  const isWatch = room.roomType === 'WATCH';
  const isLive = (room.listenerCount ?? 0) > 0;
  const labels = getRoomLabels(room.roomType);
  const currentItem = room.currentPlaylistItem ?? null;
  const hasArtwork = Boolean(currentItem?.thumbnailUrl);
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
    <div className="group border-theme bg-theme-surface hover:border-theme-strong hover:bg-theme-elevated relative flex h-full min-h-20 w-full items-center rounded-2xl border shadow-xs transition-all duration-150 hover:-translate-y-0.5 motion-reduce:transform-none">
      <Link
        to={`/${encodeURIComponent(room.id)}`}
        prefetch="intent"
        onClick={handleClick}
        className="focus-visible:ring-secondary focus-visible:ring-offset-theme flex h-full min-w-0 flex-1 items-center gap-3.5 rounded-2xl p-3 text-left focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
      >
        <span
          className={classNames(
            'relative flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border',
            isWatch
              ? 'border-secondary/25 bg-secondary/10 text-secondary'
              : 'border-primary/25 bg-primary/10 text-primary',
          )}
        >
          {hasArtwork && currentItem?.thumbnailUrl && (
            <PlaylistItemArtwork
              thumbnailUrl={currentItem.thumbnailUrl}
              width={56}
              height={56}
              loading="lazy"
              className="size-14 object-cover transition-transform duration-200 group-hover:scale-105 motion-reduce:transform-none"
            />
          )}
          {!hasArtwork && (
            <PlayIcon aria-hidden="true" className="size-5 opacity-75" />
          )}
          {room.isPlaying && isLive && (
            <span
              aria-hidden="true"
              className={classNames(
                'absolute right-1 bottom-1 size-2 rounded-full ring-2 ring-theme-surface',
                isWatch ? 'bg-secondary' : 'bg-primary',
              )}
            />
          )}
        </span>

        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5">
            <span className="text-theme truncate text-sm font-medium">
              {room.name}
            </span>
            <span
              className={classNames(
                'shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-medium',
                isWatch
                  ? 'bg-secondary/12 text-cyan-800 dark:text-secondary'
                  : 'bg-primary/12 text-pink-800 dark:text-primary',
              )}
            >
              {isWatch ? 'Watch' : 'Music'}
            </span>
            {adminBadge && (
              <span className="border-theme bg-theme-elevated text-theme-muted shrink-0 rounded-full border px-1.5 py-0.5 text-[10px] font-medium">
                Admin
              </span>
            )}
          </span>

          {nowPlayingSubtitle && (
            <span className="text-theme-muted mt-0.5 block truncate text-xs">
              {nowPlayingSubtitle}
            </span>
          )}

          <span className="text-theme-subtle mt-1 flex items-center gap-1.5 truncate text-xs tabular-nums">
            {hasDetails && (
              <>
                {isLive && (
                  <span
                    aria-hidden="true"
                    className={classNames(
                      'size-1.5 shrink-0 rounded-full',
                      isWatch ? 'bg-secondary' : 'bg-primary',
                    )}
                  />
                )}
                <span className="truncate">
                  {room.listenerCount} {labels.activity} ·{' '}
                  {room.playlistItemCount}{' '}
                  {room.playlistItemCount === 1 ? labels.item : labels.items}
                </span>
              </>
            )}
            {!hasDetails && detailsPlaceholder}
          </span>
        </span>

        {!onToggleFavourite && (
          <ChevronRightIcon
            aria-hidden="true"
            className="text-theme-subtle group-hover:text-theme size-4 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5 motion-reduce:transform-none"
          />
        )}
      </Link>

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
            'mr-2 inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary',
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
