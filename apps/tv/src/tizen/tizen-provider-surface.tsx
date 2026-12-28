import type { PlaybackStateV2, PlaylistItem } from '@vibes/models';
import { SoundCloudPlayer } from '@vibes/ui/web/player/SoundCloudPlayer';
import { useGenerationMessage } from '@/hooks/use-generation-message';
import { YouTubeIframePlayer } from '@/tizen/youtube-iframe-player';

interface TizenProviderSurfaceProps {
  isGenerating: boolean;
  musicRoom: boolean;
  preloadSoundCloudItem: PlaylistItem | null;
  playback: PlaybackStateV2;
}

export function TizenProviderSurface({
  isGenerating,
  musicRoom,
  preloadSoundCloudItem,
  playback,
}: TizenProviderSurfaceProps) {
  const generationMessage = useGenerationMessage(isGenerating);
  const playlistItem = playback.currentPlaylistItem;

  return (
    <>
      {musicRoom && (
        <SoundCloudPlayer
          fill
          isVisible={playlistItem?.sourceType === 'soundcloud'}
          preloadPlaylistItem={preloadSoundCloudItem}
        />
      )}
      {playlistItem?.sourceType === 'youtube' && (
        <YouTubeIframePlayer
          key={`${playlistItem.sourceId}:${playback.updatedAt}`}
          isPlaying={playback.isPlaying}
          positionMs={playback.positionMs}
          sourceId={playlistItem.sourceId}
          title={playlistItem.title}
        />
      )}
      {!playlistItem && isGenerating && (
        <div className="tv-space-y-6 bg-tv-surface absolute inset-0 flex flex-col items-center justify-center">
          <div className="border-tv-border border-t-accent size-14 animate-spin rounded-full border-4" />
          <div className="animate-pulse text-3xl">{generationMessage}</div>
          <div className="text-tv-muted text-xl">
            Playlist items will appear here automatically.
          </div>
        </div>
      )}
      {!playlistItem && !isGenerating && (
        <div className="text-tv-muted absolute inset-0 flex items-center justify-center bg-black text-4xl">
          Nothing playing yet
        </div>
      )}
    </>
  );
}
