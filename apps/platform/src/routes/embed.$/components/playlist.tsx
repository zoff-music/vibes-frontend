import type { PlaylistItem } from '@vibes/models';
import {
  EmbedQueuePlaylistItem,
  loadMotionLayoutFeatures,
  useProgressiveList,
} from '@vibes/ui/web';
import { AnimatePresence, LazyMotion, m as motion } from 'framer-motion';

interface Props {
  playlistItems: PlaylistItem[];
  votingEnabled: boolean;
  onVote: (playlistItemId: string) => void;
}

export function EmbedPlaylist({ playlistItems, votingEnabled, onVote }: Props) {
  const [visibleCount, sentinelRef] = useProgressiveList(playlistItems.length);
  const visiblePlaylistItems = playlistItems.slice(0, visibleCount);

  return (
    <section className="bg-theme-surface flex h-full min-h-0 min-w-0 flex-col rounded-xl px-1.5 pb-1.5">
      <div className="border-theme flex min-h-11 shrink-0 items-center justify-between gap-2 border-b px-2">
        <h2 className="text-theme font-sans text-sm font-semibold tracking-normal normal-case">
          Up next
          <span className="text-theme-subtle ml-1.5 font-normal tabular-nums">
            · {playlistItems.length}
          </span>
        </h2>
        {votingEnabled && playlistItems.length > 0 && (
          <span className="text-theme-muted text-xs">Tap to vote</span>
        )}
      </div>
      <div
        className="relative min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-none pr-0.5"
        data-embed-scroll
      >
        <div className="divide-y divide-(--theme-border)">
          <LazyMotion features={loadMotionLayoutFeatures}>
            <AnimatePresence initial={false} mode="popLayout">
              {visiblePlaylistItems.map((playlistItem) => (
                <motion.div
                  key={playlistItem.id}
                  layout="position"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{
                    opacity: 0,
                    y: -10,
                    transition: { duration: 0.15 },
                  }}
                  transition={{
                    duration: 0.18,
                    ease: 'easeOut',
                  }}
                >
                  <EmbedQueuePlaylistItem
                    playlistItem={playlistItem}
                    votingEnabled={votingEnabled}
                    onVote={onVote}
                  />
                </motion.div>
              ))}
            </AnimatePresence>
          </LazyMotion>
          {visibleCount < playlistItems.length && (
            <div aria-hidden="true" className="h-10" ref={sentinelRef} />
          )}
          {playlistItems.length === 0 && (
            <div className="text-theme-muted p-6 text-center text-sm">
              The queue is empty
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
