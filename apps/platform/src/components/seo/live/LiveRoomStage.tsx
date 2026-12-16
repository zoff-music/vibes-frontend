import type { PlaylistItem } from '@vibes/models';
import { AnimatePresence, m as motion } from 'framer-motion';

interface LiveRoomStageProps {
  playlistItem: PlaylistItem;
  playing: boolean;
  watch: boolean;
}

export function LiveRoomStage({
  playlistItem,
  playing,
  watch,
}: LiveRoomStageProps) {
  return (
    <AnimatePresence initial={false}>
      <motion.div
        key={playlistItem.id}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.8, ease: 'easeInOut' }}
        className="absolute inset-0"
        aria-hidden="true"
      >
        {watch && (
          <img
            src={playlistItem.thumbnailUrl}
            alt=""
            className="size-full object-cover"
          />
        )}
        {!watch && (
          <>
            <img
              src={playlistItem.thumbnailUrl}
              alt=""
              loading="lazy"
              decoding="async"
              className="absolute inset-0 h-full w-full scale-125 object-cover opacity-60 blur-2xl"
            />
            <div className="absolute inset-0 flex items-center justify-center p-[8%]">
              <motion.div
                animate={{ scale: playing ? [1, 1.02, 1] : 1 }}
                transition={{
                  duration: 4,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
                className="h-full"
              >
                <img
                  src={playlistItem.thumbnailUrl}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  width={240}
                  height={240}
                  className="aspect-square h-full w-auto rounded-lg object-cover shadow-2xl"
                />
              </motion.div>
            </div>
          </>
        )}
      </motion.div>
    </AnimatePresence>
  );
}
