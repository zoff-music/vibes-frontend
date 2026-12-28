import { useRoomEventsV3 } from '@vibes/api';
import { Toast } from '@vibes/ui/web';
import {
  useEmbedLocalPlayback,
  useEmbedRoomActions,
  useEmbedRoomState,
} from '../hooks/use-embed-room';
import { useEmbedVisibility } from '../hooks/use-embed-visibility';
import type { EmbedLoaderData } from '../loader';
import { embedApi } from '../utils/embedApi';
import { EmbedPlayerCard } from './player-card';
import { EmbedPlaylist } from './playlist';
import { EmbedRoomHeader } from './room-header';

interface Props {
  loaderData: EmbedLoaderData;
}

export function EmbedRoomView({ loaderData }: Props) {
  const { roomId, options } = loaderData;
  const visible = useEmbedVisibility();
  const roomState = useEmbedRoomState(loaderData, visible);
  const actions = useEmbedRoomActions({ roomMode: roomState.room.mode });
  const {
    currentPlaylistItem,
    hasLocalPlaybackChanges,
    isPlaying,
    positionMs,
    room,
    playlistItems,
  } = roomState;
  const canSkip =
    Boolean(currentPlaylistItem) &&
    room.mode !== 'host' &&
    room.settings.skipAllowed;
  const localPlayback = useEmbedLocalPlayback({
    canPlay: options.player && Boolean(currentPlaylistItem),
    canSkip: options.skip && canSkip,
    autoplay: options.player && options.autoplay,
    currentPlaylistItem,
    isPlaying,
    onSkip: actions.handleSkip,
    roomId,
    roomMode: room.mode,
  });
  // Active playback must keep receiving track changes in the background.
  useRoomEventsV3(
    visible || localPlayback.started ? roomId : undefined,
    roomState.sseCallbacks,
    embedApi.v3,
    {
      client: 'embed',
      playlist: options.playlist ? 'changes' : 'none',
      members: false,
    },
  );
  const durationMs = (currentPlaylistItem?.duration ?? 0) * 1000;
  const queuedPlaylistItems = playlistItems.filter(
    (playlistItem) => playlistItem.id !== currentPlaylistItem?.id,
  );
  const enabledProviders = loaderData.providers.filter((provider) =>
    room.settings.enabledSources.includes(provider),
  );
  const player = options.player && (
    <EmbedPlayerCard
      autoplay={options.autoplay}
      localPlayback={localPlayback}
      currentPlaylistItem={currentPlaylistItem}
      durationMs={durationMs}
      enabledProviders={enabledProviders}
      positionMs={positionMs}
      playlistItems={playlistItems}
    />
  );
  const showPlayerAndPlaylist = options.player && options.playlist;
  const showPlayerOnly = options.player && !options.playlist;
  const showPlaylistOnly = !options.player && options.playlist;
  const showEmptyState = !options.player && !options.playlist;

  return (
    <main className="bg-theme text-theme h-full min-h-0 overflow-hidden">
      <section className="flex h-full w-full flex-col overflow-hidden">
        <EmbedRoomHeader
          canControlPlayback={Boolean(currentPlaylistItem)}
          canSkip={canSkip}
          isPlaying={
            localPlayback.started &&
            isPlaying &&
            !localPlayback.isPlaybackBlocked
          }
          showPlaybackControls={options.player}
          onPlayPause={localPlayback.handlePlayPause}
          onReset={actions.handleReset}
          onSkip={actions.handleSkip}
          room={room}
          roomId={roomId}
          showReset={
            options.player &&
            Boolean(currentPlaylistItem) &&
            hasLocalPlaybackChanges
          }
          showSkip={options.skip}
        />

        {showPlayerAndPlaylist && (
          <div
            className="embed-columns:grid-cols-[minmax(202px,1.15fr)_minmax(14rem,0.85fr)] embed-columns:grid-rows-[minmax(202px,1fr)] grid min-h-0 flex-1 grid-rows-[minmax(202px,1.2fr)_minmax(7.5rem,0.8fr)] gap-3 overflow-x-hidden overflow-y-auto overscroll-none p-3 [@media(height<26rem)]:gap-1.5 [@media(height<26rem)]:p-1.5"
            data-embed-scroll
          >
            {player}
            <EmbedPlaylist
              queue={roomState.queue}
              playlistItems={queuedPlaylistItems}
              votingEnabled={options.vote}
              onVote={actions.handleVote}
            />
          </div>
        )}
        {showPlayerOnly && (
          <div className="flex min-h-0 flex-1 justify-center overflow-hidden p-3 [@media(height<26rem)]:p-1.5">
            <div className="h-full min-h-0 w-full max-w-5xl">{player}</div>
          </div>
        )}
        {showPlaylistOnly && (
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden p-2 sm:p-3">
            <EmbedPlaylist
              queue={roomState.queue}
              playlistItems={queuedPlaylistItems}
              votingEnabled={options.vote}
              onVote={actions.handleVote}
            />
          </div>
        )}
        {showEmptyState && (
          <div className="text-theme-muted flex min-h-0 flex-1 items-center justify-center p-4 text-center text-xs">
            This embed has no visible player or playlist.
          </div>
        )}
      </section>
      {actions.toast && (
        <Toast
          message={actions.toast.message}
          onClose={actions.dismissToast}
          type={actions.toast.type}
        />
      )}
    </main>
  );
}
