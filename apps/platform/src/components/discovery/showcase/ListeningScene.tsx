import type { PlaylistItem } from '@vibes/models';
import { classNames } from '@vibes/shared';
import {
  ListenerCount,
  NowPlayingPlaylistItem,
  PlaybackProgress,
  ProviderAttributionMark,
} from '@vibes/ui/web';
import { AnimatePresence, m as motion } from 'framer-motion';
import { useEffect, useState } from 'preact/compat';
import { usePlaybackPreview } from '../../../hooks/discovery/usePlaybackPreview';
import { DemoRoomHeader } from '../../seo/live/DemoChrome';
import { LiveRoomStage } from '../../seo/live/LiveRoomStage';
import {
  queueDemoPlaylistItems,
  watchDemoPlaylistItems,
} from '../../seo/preview';

interface ListeningSceneProps {
  playing: boolean;
  watch?: boolean;
}

// Mira opens the link a little later and lands at the same point in the song.
export function ListeningScene({
  playing,
  watch = false,
}: ListeningSceneProps) {
  const source = watch ? watchDemoPlaylistItems : queueDemoPlaylistItems;
  const { state } = usePlaybackPreview(false, playing, source);
  const joined = useJoinLoop(playing);

  const playlistItem = source[state.track % source.length];
  const listeners = joined ? 2 : 1;

  return (
    <div
      inert
      className="flex min-w-0 items-end justify-center gap-3 px-3 pt-6 pb-2 sm:gap-5 sm:px-6"
    >
      <section aria-label="Your laptop" className="min-w-0 flex-[1.7]">
        <div className="border-theme bg-theme @container overflow-hidden rounded-2xl border shadow-2xl">
          <DemoRoomHeader
            name={watch ? 'afterhours' : 'electro'}
            watch={watch}
            className="max-sm:hidden"
          />
          <div className="grid min-w-0 gap-2 p-2 sm:p-3 @md:grid-cols-2 @md:gap-3">
            <div className="relative aspect-video overflow-hidden rounded-xl bg-black @md:aspect-square">
              <LiveRoomStage
                playlistItem={playlistItem}
                playing={playing}
                watch={watch}
              />
            </div>
            <div className="border-theme bg-theme-surface min-w-0 self-center rounded-xl border p-2.5 @md:p-3">
              <MiniNowPlaying
                playlistItem={playlistItem}
                positionMs={state.position}
                durationMs={state.durationMs}
                listeners={listeners}
                watch={watch}
              />
            </div>
          </div>
        </div>
        <div className="bg-theme-hover mx-auto h-2 w-[108%] -translate-x-[3.7%] rounded-b-xl" />
        <p className="text-theme-muted mt-3 text-center text-xs">You</p>
      </section>

      <section aria-label="Mira’s phone" className="w-32 shrink-0 sm:w-40">
        <div className="bg-theme relative aspect-[9/17] overflow-hidden rounded-[1.75rem] border-4 border-[#302139] p-2 shadow-2xl">
          <span className="absolute top-1.5 left-1/2 h-1.5 w-10 -translate-x-1/2 rounded-full bg-[#302139]" />
          <AnimatePresence initial={false} mode="wait">
            {!joined && (
              <motion.div
                key="link"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.3 }}
                className="flex h-full flex-col items-center justify-center gap-3 text-center"
              >
                <span className="border-theme bg-theme-surface text-theme rounded-full border px-3 py-1.5 text-xs">
                  {watch ? 'zoff.me/afterhours' : 'zoff.me/electro'}
                </span>
                <span className="border-theme border-t-primary size-4 animate-spin rounded-full border-2" />
                <span className="text-theme-muted text-2xs">Joining…</span>
              </motion.div>
            )}
            {joined && (
              <motion.div
                key="room"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                className="flex h-full flex-col gap-2 pt-3"
              >
                <div className="relative aspect-square overflow-hidden rounded-xl bg-black">
                  <LiveRoomStage
                    playlistItem={playlistItem}
                    playing={playing}
                    watch={watch}
                  />
                </div>
                <MiniNowPlaying
                  playlistItem={playlistItem}
                  positionMs={state.position}
                  durationMs={state.durationMs}
                  listeners={listeners}
                  watch={watch}
                  compact
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        <p className="text-theme-muted mt-3 text-center text-xs">
          Mira, across town
        </p>
      </section>
    </div>
  );
}

interface MiniNowPlayingProps {
  playlistItem: PlaylistItem;
  positionMs: number;
  durationMs: number;
  listeners: number;
  compact?: boolean;
  watch: boolean;
}

function MiniNowPlaying({
  playlistItem,
  positionMs,
  durationMs,
  listeners,
  compact = false,
  watch,
}: MiniNowPlayingProps) {
  return (
    <div className="min-w-0">
      {!compact && (
        <div className="mb-2 hidden items-center justify-between gap-2 @md:flex">
          <span className="text-theme-muted flex items-center gap-1.5 text-xs font-medium whitespace-nowrap">
            <span className="bg-secondary size-1.5 rounded-full" />
            Now playing
          </span>
          <ListenerCount
            count={listeners}
            variant="inline"
            roomType={watch ? 'WATCH' : 'MUSIC'}
            className="whitespace-nowrap"
          />
        </div>
      )}
      {!compact && (
        <div className="hidden @xs:block">
          <NowPlayingPlaylistItem
            playlistItem={playlistItem}
            isPlaying
            providerLink={false}
            animate={false}
            showStatus={false}
            density="compact"
          />
        </div>
      )}
      {/* The full player row leaves no space for its title on narrow laptops. */}
      <div className={classNames('min-w-0 px-1', !compact && '@xs:hidden')}>
        <p className="text-theme truncate text-xs font-semibold">
          {playlistItem.title}
        </p>
        <div className="flex flex-wrap items-center justify-between gap-x-1">
          <p className="text-theme-muted text-2xs mt-0.5 truncate">
            {listeners} {watch ? 'watching' : 'listening'}
          </p>
          {!compact && (
            <ProviderAttributionMark
              provider={playlistItem.sourceType}
              title={playlistItem.title}
            />
          )}
        </div>
      </div>
      <div className="mt-2">
        <PlaybackProgress
          durationMs={durationMs}
          positionMs={positionMs}
          showTimes={!compact}
        />
      </div>
    </div>
  );
}

function useJoinLoop(playing: boolean) {
  const [joined, setJoined] = useState(true);

  useEffect(() => {
    if (!playing) {
      setJoined(true);

      return;
    }

    let timeout = 0;
    const loop = (next: boolean) => {
      setJoined(next);
      timeout = window.setTimeout(() => loop(!next), next ? 9000 : 2200);
    };

    loop(false);

    return () => window.clearTimeout(timeout);
  }, [playing]);

  return joined;
}
