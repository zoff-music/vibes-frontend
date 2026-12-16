import {
  ListenerCount,
  PlaybackProgress,
  ProviderAttributionMark,
} from '@vibes/ui/web';
import { AnimatePresence, MotionConfig, m as motion } from 'framer-motion';
import { useEffect, useState } from 'preact/compat';
import { QRCodeSVG } from 'qrcode.react';
import { MusicDemo } from './MusicDemo';
import { queueDemoPlaylistItems, watchDemoPlaylistItems } from './preview';
import { useShowcaseMotion } from './useShowcaseMotion';

const counts = [2, 3, 5, 6];

// Party screen on a TV: the video plays big and friends scan in to join.
interface PartyScreenDemoProps {
  autoplay?: boolean;
  watch?: boolean;
}

export function PartyScreenDemo({
  autoplay = true,
  watch = false,
}: PartyScreenDemoProps) {
  const video = watch ? watchDemoPlaylistItems[0] : queueDemoPlaylistItems[0];
  const { ref, state, actions } = useShowcaseMotion(autoplay);
  const [tick, setTick] = useState(0);
  const [positionMs, setPositionMs] = useState(96_000);
  const count = state.paused ? counts[counts.length - 1] : counts[tick];

  useEffect(() => {
    if (!state.playing) return;

    const interval = window.setInterval(() => {
      setTick((value) => (value + 1) % counts.length);
    }, 2200);
    const clock = window.setInterval(() => {
      setPositionMs((value) =>
        value >= video.duration * 1000 ? 96_000 : value + 250,
      );
    }, 250);

    return () => {
      window.clearInterval(interval);
      window.clearInterval(clock);
    };
  }, [state.playing, video.duration]);

  return (
    <MotionConfig reducedMotion="user">
      <MusicDemo
        elementRef={ref}
        label={watch ? 'Cinema mode preview' : 'Party mode preview'}
        detail="Guests can scan a room code on the big screen to join the queue and vote."
        caption="This example QR code opens room setup."
        paused={state.paused}
        onToggle={actions.toggle}
        presentation="stage"
      >
        <div aria-hidden="true" inert className="px-2 pt-2 pb-4 sm:px-6">
          <div className="rounded-2xl border-8 border-[#1a1226] bg-[#0b0814] p-2 shadow-xl sm:p-3">
            <div className="relative aspect-video overflow-hidden rounded-2xl bg-black">
              <img
                src={video.thumbnailUrl}
                className="size-full object-cover"
                alt=""
              />
              <div className="absolute inset-0 bg-linear-to-t from-black/70 via-transparent to-transparent" />
              <div className="absolute top-3 left-3 rounded-lg bg-black/60 p-2">
                <ProviderAttributionMark
                  provider="youtube"
                  title={video.title}
                />
              </div>
              <span className="absolute top-3 right-3 rounded-full bg-black/50 px-3 py-1 text-white">
                <AnimatePresence initial={false} mode="popLayout">
                  <motion.span
                    key={count}
                    initial={{ opacity: 0, y: -8, scale: 1.2 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8 }}
                    transition={{ type: 'spring', stiffness: 380, damping: 18 }}
                    className="block [&>div]:text-white"
                  >
                    <ListenerCount
                      count={count}
                      roomType={watch ? 'WATCH' : 'MUSIC'}
                      variant="inline"
                    />
                  </motion.span>
                </AnimatePresence>
              </span>
              <div className="absolute right-4 bottom-3 left-4 text-white">
                <p className="font-pixel truncate text-base sm:text-xl">
                  {video.publisher} · {video.title}
                </p>
                <div className="mt-1 [&_.text-theme-muted]:text-white/70">
                  <PlaybackProgress
                    durationMs={video.duration * 1000}
                    positionMs={positionMs}
                  />
                </div>
              </div>
            </div>
            <div className="border-theme bg-theme-surface mt-3 flex items-center gap-4 rounded-2xl border p-3 sm:gap-5 sm:p-4">
              <div className="relative inline-flex shrink-0 overflow-hidden rounded-2xl bg-white p-2">
                <QRCodeSVG
                  value={
                    watch
                      ? 'https://zoff.me/rooms/create?type=watch'
                      : 'https://zoff.me/rooms/create'
                  }
                  size={88}
                  bgColor="#ffffff"
                  fgColor="#000000"
                  level="M"
                  className="size-18 sm:size-22"
                />
                <motion.span
                  animate={{ y: state.playing ? [0, 76, 0] : 38 }}
                  transition={{
                    duration: 2.2,
                    repeat: state.playing ? Infinity : 0,
                    ease: 'easeInOut',
                  }}
                  className="bg-secondary shadow-secondary-soft absolute inset-x-1 top-2 h-0.5"
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="dark:text-secondary text-xs font-medium text-cyan-800">
                  Scan to join
                </p>
                <p className="text-theme mt-1 truncate text-lg font-semibold">
                  afterhours
                </p>
                <p className="text-theme-muted mt-1 text-xs">
                  {watch
                    ? 'Add videos and vote from your phone'
                    : 'Request songs and vote from your phone'}
                </p>
              </div>
            </div>
          </div>
          <div className="mx-auto h-3 w-1/4 rounded-b-xl bg-[#1a1226]" />
        </div>
      </MusicDemo>
    </MotionConfig>
  );
}
