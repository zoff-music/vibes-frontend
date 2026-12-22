import type { PlaylistItem } from '@vibes/models';
import {
  playlistItemWebpThumbnail,
  resolvePlaylistItemThumbnail,
} from '@vibes/shared';
import {
  formatPlaybackMilliseconds,
  getPlaybackPresentation,
} from '@vibes/ui/shared';
import { PlayIcon } from '@vibes/ui/web';
import { lazy, Suspense } from 'preact/compat';
import type { useEmbedLocalPlayback } from '../hooks/use-embed-room';
import { EmbedSourceIcon } from './source-icon';

const LazyPlayerSource = lazy(async () => {
  const module = await import('./player-source');
  return { default: module.EmbedPlayerSource };
});

interface Props {
  autoplay: boolean;
  localPlayback: ReturnType<typeof useEmbedLocalPlayback>;
  currentPlaylistItem: PlaylistItem | null;
  durationMs: number;
  enabledProviders: string[];
  positionMs: number;
  playlistItems: PlaylistItem[];
}

export function EmbedPlayerCard({
  autoplay,
  localPlayback,
  currentPlaylistItem,
  durationMs,
  enabledProviders,
  positionMs,
  playlistItems,
}: Props) {
  const { boundedPositionMs, progress } = getPlaybackPresentation(
    positionMs,
    durationMs,
  );

  return (
    <div className="[container-type:size] flex h-full min-h-0 min-w-0 flex-col gap-2 overflow-hidden">
      <div className="border-theme relative min-h-[202px] min-w-[202px] flex-1 overflow-hidden rounded-xl border bg-black">
        {currentPlaylistItem && !localPlayback.started && (
          <button
            type="button"
            className="group relative grid h-full w-full cursor-pointer place-items-center focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white"
            onClick={localPlayback.handlePlay}
            aria-label={`Play ${currentPlaylistItem.title}`}
          >
            <img
              src={
                playlistItemWebpThumbnail(currentPlaylistItem.thumbnailUrl) ??
                resolvePlaylistItemThumbnail(
                  currentPlaylistItem.thumbnailUrl,
                  true,
                )
              }
              alt=""
              loading="lazy"
              decoding="async"
              className="absolute inset-0 h-full w-full object-cover opacity-75"
              onError={({ currentTarget }) => {
                const fallback = resolvePlaylistItemThumbnail(
                  currentPlaylistItem.thumbnailUrl,
                  true,
                );
                if (currentTarget.getAttribute('src') !== fallback)
                  currentTarget.src = fallback;
              }}
            />
            <span className="relative rounded-full bg-black/75 p-4 text-white transition-colors group-hover:bg-black/90">
              <PlayIcon className="size-7" aria-hidden="true" />
            </span>
          </button>
        )}
        {!currentPlaylistItem && (
          <div className="flex h-full items-center justify-center text-sm text-white">
            Nothing playing
          </div>
        )}
        {localPlayback.started && currentPlaylistItem && (
          <Suspense
            fallback={
              <span
                className="absolute inset-0 grid place-items-center text-sm text-white"
                role="status"
              >
                Loading player…
              </span>
            }
          >
            <LazyPlayerSource
              autoplay={autoplay}
              currentPlaylistItem={currentPlaylistItem}
              enabledProviders={enabledProviders}
              onLocalAlignmentChange={localPlayback.handleLocalAlignmentChange}
              onLocalInteraction={localPlayback.handleLocalPlayerInteraction}
              onNeedsUserGestureChange={
                localPlayback.handleNeedsUserGestureChange
              }
              onLocalPlay={localPlayback.handleLocalPlay}
              mediaSession={localPlayback.mediaSession}
              playlistItems={playlistItems}
            />
          </Suspense>
        )}
      </div>

      {currentPlaylistItem && (
        <div className="min-w-0 shrink-0 px-1 py-2 [@container(height<258px)]:hidden [@container(height<274px)]:py-0">
          <div className="flex items-center gap-2.5">
            <div className="min-w-0 flex-1">
              <h2 className="text-theme truncate font-sans text-sm font-semibold tracking-normal normal-case">
                {currentPlaylistItem.title}
              </h2>
              <p className="text-theme-muted mt-0.5 truncate text-xs">
                {currentPlaylistItem.publisher || 'Unknown artist'}
              </p>
            </div>
            <EmbedSourceIcon currentPlaylistItem={currentPlaylistItem} />
          </div>
          <div className="[@container(height<310px)]:hidden">
            <progress
              aria-label="Playback progress"
              className="progress-bar mt-2.5 h-1 w-full"
              max={1}
              value={Math.min(progress, 1)}
            />
            <div className="text-2xs text-theme-subtle mt-1 flex justify-between font-mono tabular-nums">
              <span>{formatPlaybackMilliseconds(boundedPositionMs)}</span>
              <span>{formatPlaybackMilliseconds(durationMs)}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
