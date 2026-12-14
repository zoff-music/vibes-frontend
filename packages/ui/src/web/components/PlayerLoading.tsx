import type { PlaylistItem } from '@vibes/models';
import { PlaylistItemArtwork } from './PlaylistItemArtwork';

interface PlayerLoadingProps {
  playlistItem: PlaylistItem;
  status?: string;
  onPlay?: () => void;
}

export function PlayerLoading({
  playlistItem,
  status = 'Loading player...',
  onPlay,
}: PlayerLoadingProps) {
  return (
    <div className="[container-type:size] pointer-events-none absolute inset-0 flex items-center justify-center bg-black">
      {/* SIGNAL CRT */}
      <div className="pointer-events-none absolute inset-0 z-1 overflow-hidden">
        <div className="vhs-scanlines h-full w-full animate-none! opacity-20 mix-blend-overlay" />
        <div className="crt-overlay pointer-events-none !absolute inset-0 !z-2 opacity-10" />
      </div>
      {/* Server-rendered now playing: visible at first paint while the provider player loads. */}
      <div className="relative z-10 flex h-full w-full flex-col items-center justify-center gap-[min(2cqh,0.5rem)] px-6 text-center">
        {/* Same preloaded artwork as the now-playing card, revealed before hydration. */}
        <PlaylistItemArtwork
          thumbnailUrl={playlistItem.thumbnailUrl}
          width={320}
          height={180}
          fetchPriority="high"
          className="mb-1 aspect-video w-36 max-w-[55cqh] rounded-xl border border-white/10 object-cover shadow-lg sm:w-56"
        />
        <p className="font-display line-clamp-2 text-[clamp(1rem,8cqh,1.875rem)] leading-tight text-white">
          {playlistItem.title}
        </p>
        {playlistItem.publisher && (
          <p className="line-clamp-1 text-sm text-white/70">
            {playlistItem.publisher}
          </p>
        )}
        <div className="flex h-11 shrink-0 items-center">
          {onPlay && (
            <button
              type="button"
              className="text-caption pointer-events-auto min-h-11 cursor-pointer rounded-full border border-white/30 bg-white/10 px-6 font-mono tracking-widest text-white uppercase after:absolute after:inset-0 hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              onClick={onPlay}
            >
              <span aria-hidden="true">▶ </span>
              Click to play
            </button>
          )}
          {!onPlay && (
            <p
              role="status"
              className="text-2xs inline-flex items-center gap-2 tracking-widest text-white/60 uppercase"
            >
              <span
                aria-hidden="true"
                className="border-t-primary h-3 w-3 rounded-full border-2 border-white/30 motion-safe:animate-spin"
              />
              {status}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
