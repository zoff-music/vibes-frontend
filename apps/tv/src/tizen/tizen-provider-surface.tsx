import type { PlaybackStateV2 } from '@vibes/models';
import { usePlaybackStore } from '@vibes/shared';
import { SoundCloudPlayer } from '@vibes/ui/web';
import { useLayoutEffect } from 'preact/compat';
import { useGenerationMessage } from '@/hooks/use-generation-message';
import { YouTubeIframePlayer } from '@/tizen/youtube-iframe-player';

interface TizenProviderSurfaceProps {
  onSoundCloudEnded: () => void;
  isGenerating: boolean;
  playback: PlaybackStateV2;
}

export function TizenProviderSurface({
  onSoundCloudEnded,
  isGenerating,
  playback,
}: TizenProviderSurfaceProps) {
  const generationMessage = useGenerationMessage(isGenerating);
  const playlistItem = playback.currentPlaylistItem;

  if (isGenerating && !playlistItem) {
    return (
      <div className="tv-space-y-6 bg-tv-surface flex h-full flex-col items-center justify-center">
        <div className="border-tv-border border-t-accent size-14 animate-spin rounded-full border-4" />
        <div className="animate-pulse text-3xl">{generationMessage}</div>
        <div className="text-tv-muted text-xl">
          Playlist items will appear here automatically.
        </div>
      </div>
    );
  }

  if (!playlistItem) {
    return (
      <div className="text-tv-muted flex h-full items-center justify-center bg-black text-4xl">
        Nothing playing yet
      </div>
    );
  }

  if (playlistItem.sourceType === 'youtube') {
    return (
      <YouTubeIframePlayer
        key={`${playlistItem.sourceId}:${playback.updatedAt}`}
        isPlaying={playback.isPlaying}
        positionMs={playback.positionMs}
        sourceId={playlistItem.sourceId}
        title={playlistItem.title}
      />
    );
  }

  if (playlistItem.sourceType === 'soundcloud') {
    return <TizenSoundCloud playback={playback} onEnded={onSoundCloudEnded} />;
  }

  return (
    <div className="relative flex h-full items-center justify-center overflow-hidden bg-black">
      <img
        alt=""
        className="absolute inset-0 h-full w-full object-cover opacity-40"
        src={playlistItem.thumbnailUrl}
      />
      <img
        alt=""
        className="relative size-80 rounded-3xl object-cover"
        src={playlistItem.thumbnailUrl}
      />
    </div>
  );
}

function TizenSoundCloud({
  playback,
  onEnded,
}: {
  playback: PlaybackStateV2;
  onEnded: () => void;
}) {
  useLayoutEffect(() => {
    usePlaybackStore.getState().setPlaybackState(playback);
    return () => usePlaybackStore.getState().stopAutoUpdate();
  }, [playback]);

  return <SoundCloudPlayer fill allowUnmutedAutoplay onEnded={onEnded} />;
}
