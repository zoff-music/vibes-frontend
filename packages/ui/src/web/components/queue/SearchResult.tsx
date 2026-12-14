import { formatDuration, resolvePlaylistItemThumbnail } from '@vibes/shared';
import type { ReactNode } from 'preact/compat';
import { Button } from '../Button';

interface PlaylistItemSearchResultProps {
  title: string;
  publisher: string;
  thumbnailUrl: string;
  durationSeconds?: number;
  onSelect: () => void;
  /** A visible action supplies the accessible name along with the track details. */
  actionLabel?: string;
  attribution?: ReactNode;
  children?: ReactNode;
}

export function PlaylistItemSearchResult({
  title,
  publisher,
  thumbnailUrl,
  durationSeconds,
  onSelect,
  actionLabel,
  attribution,
  children,
}: PlaylistItemSearchResultProps) {
  return (
    <div
      data-playlist-item=""
      className="border-theme @container min-w-0 border-t first:border-t-0"
    >
      <div className="flex min-w-0 items-center">
        <Button
          data-playlist-action=""
          onClick={onSelect}
          variant="ghost"
          shape="rounded"
          size="none"
          {...(!actionLabel && {
            'aria-label': `Add ${title} by ${publisher}`,
          })}
          className={
            attribution
              ? 'hover:bg-theme min-w-0 flex-1 justify-start gap-3 py-2.5 pr-2 pl-3 text-left @sm:gap-3.5 @sm:py-3 @sm:pr-2 @sm:pl-4'
              : 'hover:bg-theme min-w-0 flex-1 justify-start gap-3 px-3 py-2.5 text-left @sm:gap-3.5 @sm:px-4 @sm:py-3'
          }
        >
          <div className="relative shrink-0">
            <img
              src={resolvePlaylistItemThumbnail(thumbnailUrl)}
              alt=""
              loading="lazy"
              decoding="async"
              width={112}
              height={80}
              className="border-theme bg-theme-surface h-12 w-16 rounded-lg border object-cover @sm:h-14 @sm:w-20"
            />
          </div>
          <div className="flex min-w-0 flex-1 flex-col justify-center">
            <h4 className="text-theme font-body line-clamp-2 text-xs leading-snug normal-case @sm:text-sm">
              {title}
            </h4>
            <div className="text-theme-muted mt-1 flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs">
              <span className="line-clamp-1 min-w-0">{publisher}</span>
              {durationSeconds !== undefined && (
                <>
                  <span aria-hidden="true" className="text-theme-subtle">
                    ·
                  </span>
                  <span className="text-theme-muted shrink-0 tabular-nums">
                    {formatDuration(durationSeconds)}
                  </span>
                </>
              )}
            </div>
            {actionLabel && (
              <span className="mt-1 text-xs text-pink-800 dark:text-pink-300">
                {actionLabel}
              </span>
            )}
            {children}
          </div>
        </Button>
        {attribution && (
          <div className="flex shrink-0 items-center self-stretch pr-1">
            {attribution}
          </div>
        )}
      </div>
    </div>
  );
}
