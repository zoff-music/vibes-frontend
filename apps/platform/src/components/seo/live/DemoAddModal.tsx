import type { PlaylistItem } from '@vibes/models';
import {
  Button,
  CheckIcon,
  CloseIcon,
  PlaylistItemSearchResult,
  ProviderIcon,
  SearchIcon,
} from '@vibes/ui/web';
import { AnimatePresence, m as motion } from 'framer-motion';
import { useEffect, useState } from 'preact/compat';
import type { DemoModal } from '../hooks/useLiveRoomDemo';

interface DemoAddModalProps {
  modal: DemoModal;
  query: string;
  result: PlaylistItem;
  alternatives: PlaylistItem[];
  watch: boolean;
  typing: boolean;
}

const noop = () => {};

// The room's Add song dialog, drawn from the same pieces as AddToQueueModal.
export function DemoAddModal({
  modal,
  query,
  result,
  alternatives,
  watch,
  typing,
}: DemoAddModalProps) {
  const typed = useTypedQuery(query, typing);
  const label = watch ? 'video' : 'song';
  const text = modal === 'empty' ? '' : typed;

  return (
    <AnimatePresence>
      {modal !== 'closed' && (
        <motion.div
          key="modal"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="absolute inset-0 z-20 flex items-start justify-center bg-black/50 px-3 pt-3 backdrop-blur-[2px] sm:px-6 sm:pt-10"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.98, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.985, y: 6 }}
            transition={{
              type: 'spring',
              stiffness: 640,
              damping: 42,
              mass: 0.7,
            }}
            className="border-theme bg-theme relative w-full max-w-xl rounded-2xl border p-4 shadow-2xl sm:p-5"
          >
            <div className="mb-4 flex items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="text-theme flex items-center gap-2 text-base font-semibold">
                  <span>{watch ? 'Add video' : 'Add song'}</span>
                  {watch && (
                    <>
                      <span
                        aria-hidden="true"
                        className="text-theme-subtle font-normal"
                      >
                        /
                      </span>
                      <span className="text-theme-muted font-medium">
                        YouTube
                      </span>
                    </>
                  )}
                </p>
                <p className="text-theme-muted mt-1 text-xs">
                  Search by title, or paste a {label} or playlist link
                </p>
              </div>
              <span className="text-theme-muted -mt-1 -mr-1 inline-flex size-9 shrink-0 items-center justify-center">
                <CloseIcon className="size-4" />
              </span>
            </div>
            {!watch && (
              <div className="border-theme bg-theme-surface mb-3 inline-grid auto-cols-fr grid-flow-col rounded-xl border p-0.5">
                <span className="border-theme-strong bg-theme-elevated text-theme inline-flex h-8 items-center justify-center gap-2 rounded-[10px] border px-3.5 text-xs font-medium shadow-xs">
                  <ProviderIcon provider="youtube" className="size-3.5" />
                  YouTube
                </span>
                <span className="text-theme-muted inline-flex h-8 items-center justify-center gap-2 rounded-[10px] border border-transparent px-3.5 text-xs font-medium">
                  <ProviderIcon provider="soundcloud" className="size-3.5" />
                  SoundCloud
                </span>
              </div>
            )}

            {modal !== 'added' && (
              <div className="flex gap-2">
                <div
                  data-demo-target="search"
                  className="border-secondary bg-theme ring-secondary/25 flex h-12 min-w-0 flex-1 items-center rounded-xl border ring-2"
                >
                  <span className="text-theme-subtle shrink-0 pl-4">
                    <SearchIcon className="size-4" />
                  </span>
                  <span className="text-theme min-w-0 truncate px-2 text-sm">
                    {text}
                  </span>
                  {!text && (
                    <span className="text-theme-subtle truncate px-2 text-sm">
                      Search YouTube…
                    </span>
                  )}
                  {text && (
                    <span className="text-theme-muted mr-2 ml-auto inline-flex size-8 items-center justify-center">
                      <CloseIcon className="size-4" strokeWidth={2} />
                    </span>
                  )}
                </div>
                <Button
                  data-demo-target="submit"
                  variant="primary"
                  className="h-12 w-12 shrink-0 gap-2 rounded-xl px-0! sm:w-auto sm:min-w-28 sm:px-5!"
                  tabIndex={-1}
                >
                  <SearchIcon className="size-4" />
                  <span className="sr-only whitespace-nowrap sm:not-sr-only">
                    Search
                  </span>
                </Button>
              </div>
            )}

            {modal === 'results' && (
              <div className="animate-scale-in border-theme bg-theme-surface mt-3 overflow-hidden rounded-xl border">
                {[result, ...alternatives].map((item, index) => (
                  <div
                    key={item.id}
                    {...(index === 0 && { 'data-demo-target': 'result' })}
                  >
                    <PlaylistItemSearchResult
                      title={item.title}
                      publisher={item.publisher ?? 'Zoff preview'}
                      thumbnailUrl={item.thumbnailUrl}
                      durationSeconds={item.duration}
                      onSelect={noop}
                    />
                  </div>
                ))}
              </div>
            )}

            {modal === 'added' && (
              <div className="animate-scale-in border-secondary/30 bg-secondary/8 flex items-center gap-4 rounded-xl border p-4">
                <div className="bg-secondary/15 inline-flex size-11 shrink-0 items-center justify-center rounded-full">
                  <CheckIcon className="dark:text-secondary size-5 text-cyan-700" />
                </div>
                <div className="min-w-0">
                  <p className="text-theme text-sm font-semibold">
                    Added to the queue
                  </p>
                  <p className="text-theme-muted mt-0.5 text-xs">
                    Everyone will {watch ? 'see' : 'hear'} it soon
                  </p>
                </div>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function useTypedQuery(query: string, typing: boolean) {
  const [length, setLength] = useState(query.length);

  useEffect(() => {
    if (!typing) {
      setLength(query.length);

      return;
    }

    setLength(0);

    const interval = window.setInterval(() => {
      setLength((value) => {
        if (value < query.length) return value + 1;

        window.clearInterval(interval);

        return value;
      });
    }, 70);

    return () => window.clearInterval(interval);
  }, [query, typing]);

  return query.slice(0, length);
}
