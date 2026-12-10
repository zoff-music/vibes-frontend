import type { PlaylistItem } from '@vibes/models';
import { resolvePlaylistItemThumbnail } from '@vibes/shared';
import {
  formatPlaybackMilliseconds,
  getPlaybackPresentation,
} from '@vibes/ui/shared';
import { EmbedPlayerSource } from './player-source';
import { EmbedSourceIcon } from './source-icon';

interface Props {
  autoplay: boolean;
  currentPlaylistItem: PlaylistItem | null;
  durationMs: number;
  enabledProviders: string[];
  onLocalAlignmentChange: (isAligned: boolean) => void;
  onLocalInteraction: () => void;
  onNeedsUserGestureChange: (needsGesture: boolean) => void;
  onStartPlayback: () => void;
  positionMs: number;
  playlistItems: PlaylistItem[];
}

export function EmbedPlayerCard({
  autoplay,
  currentPlaylistItem,
  durationMs,
  enabledProviders,
  onLocalAlignmentChange,
  onLocalInteraction,
  onNeedsUserGestureChange,
  onStartPlayback,
  positionMs,
  playlistItems,
}: Props) {
  const { boundedPositionMs, progress } = getPlaybackPresentation(
    positionMs,
    durationMs,
  );

  return (
    <div className="flex h-full min-h-0 min-w-0 flex-col gap-3 overflow-hidden">
      <div className="border-theme relative min-h-[200px] min-w-[200px] flex-1 overflow-hidden rounded-xl border bg-black">
        {currentPlaylistItem && (
          <img
            src={resolvePlaylistItemThumbnail(currentPlaylistItem.thumbnailUrl)}
            alt=""
            className="h-full w-full object-cover opacity-75"
          />
        )}
        {!currentPlaylistItem && (
          <div className="text-theme-muted flex h-full items-center justify-center text-xs">
            Nothing playing
          </div>
        )}
        <EmbedPlayerSource
          autoplay={autoplay}
          currentPlaylistItem={currentPlaylistItem}
          enabledProviders={enabledProviders}
          onLocalAlignmentChange={onLocalAlignmentChange}
          onLocalInteraction={onLocalInteraction}
          onNeedsUserGestureChange={onNeedsUserGestureChange}
          onLocalPlay={onStartPlayback}
          playlistItems={playlistItems}
        />
      </div>

      <div className="border-theme bg-theme-surface min-w-0 shrink-0 rounded-xl border p-3">
        <div className="flex items-center gap-2.5">
          <div className="min-w-0 flex-1">
            <h2 className="text-theme truncate font-sans text-sm font-semibold tracking-normal normal-case">
              {currentPlaylistItem?.title ?? 'Waiting for music'}
            </h2>
            <p className="text-theme-muted mt-0.5 truncate text-xs">
              {currentPlaylistItem?.publisher ?? 'The room queue is ready'}
            </p>
          </div>
          <EmbedSourceIcon currentPlaylistItem={currentPlaylistItem} />
        </div>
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
  );
}
