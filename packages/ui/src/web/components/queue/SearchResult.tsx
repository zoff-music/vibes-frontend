import { formatDuration, resolvePlaylistItemThumbnail } from '@vibes/shared';
import type { ReactNode } from 'preact/compat';
import { Button } from '../Button';

interface PlaylistItemSearchResultProps {
  title: string;
  publisher: string;
  thumbnailUrl: string;
  durationSeconds?: number;
  onSelect: () => void;
  attribution: ReactNode;
  children?: ReactNode;
}

export function PlaylistItemSearchResult({
  title,
  publisher,
  thumbnailUrl,
  durationSeconds,
  onSelect,
  attribution,
  children,
}: PlaylistItemSearchResultProps) {
  return (
    <div className="border-theme @container min-w-0 border-t first:border-t-0">
      <div className="flex min-w-0 items-center">
        <Button
          onClick={onSelect}
          variant="ghost"
          shape="rounded"
          size="none"
          aria-label={`Add ${title} by ${publisher}`}
          className="hover:bg-theme min-w-0 flex-1 justify-start gap-2 p-2 pr-0 text-left @sm:gap-3 @sm:p-4"
        >
          <div className="relative shrink-0">
            <img
              src={resolvePlaylistItemThumbnail(thumbnailUrl)}
              alt=""
              loading="lazy"
              decoding="async"
              width={112}
              height={80}
              className="border-theme bg-theme-surface h-9 w-9 rounded-md border object-cover @sm:h-16 @sm:w-20"
            />
          </div>
          <div className="flex min-w-0 flex-1 flex-col justify-center">
            <h4 className="text-theme font-body mb-1 line-clamp-2 text-xs leading-4 normal-case @sm:text-sm">
              {title}
            </h4>
            <p className="text-theme-muted line-clamp-2 text-xs">{publisher}</p>
            {durationSeconds !== undefined && (
              <span className="text-theme-muted mt-1 text-xs tabular-nums">
                {formatDuration(durationSeconds)}
              </span>
            )}
            {children}
          </div>
        </Button>
        {/* Keep attribution aligned with each result and outside its add button. */}
        <div className="flex shrink-0 items-center self-stretch">
          {attribution}
        </div>
      </div>
    </div>
  );
}
