import { Link } from '@kasperrt/smolter/preact';
import { type PlaylistItem, usePageVisibility } from '@vibes/shared';
import { AnimatePresence, LayoutGroup, useReducedMotion } from 'framer-motion';
import React from 'preact/compat';
import { useQueueWindow } from '../../hooks/useQueueWindow';
import { QueueEmptyIcon } from '../../icons';
import { QueueFocus } from './QueueFocus';
import { QueueRow } from './QueueRow';

interface Props {
  playlistItems: PlaylistItem[];
  roomId?: string;
  onRemove?: (id: string) => void;
  onVote?: (id: string) => void;
  emptyHref?: string;
  isAdmin?: boolean;
  votingPlaylistItemId?: string | null;
}

const EmptyQueueContent = () => (
  <>
    <div className="border-theme bg-theme-surface mb-5 inline-flex h-20 w-20 items-center justify-center rounded-2xl border">
      <QueueEmptyIcon className="text-theme-muted h-10 w-10" />
    </div>
    <h3 className="text-theme mb-1.5 text-base font-semibold">
      Queue is empty
    </h3>
    <p className="text-theme-muted mb-2 text-sm">
      Add some songs to get the party started
    </p>
    <p className="jp-art text-theme-subtle text-xs">曲を追加</p>
  </>
);

const QueueListComponent: React.FC<Props> = ({
  playlistItems,
  roomId: _roomId,
  onRemove,
  onVote,
  emptyHref,
  isAdmin,
  votingPlaylistItemId,
}) => {
  const [focusedItemId, setFocusedItemId] = React.useState<string | null>(null);
  const reducedMotion = useReducedMotion();
  const pageVisible = usePageVisibility();
  const { ref, range } = useQueueWindow(playlistItems.length > 0, pageVisible);

  if (playlistItems.length === 0) {
    if (emptyHref) {
      return (
        <Link
          aria-label="Add a song"
          className="panel-surface animate-fade-in hover:border-secondary/50 hover:bg-theme-surface focus-visible:ring-secondary/60 active:scale-press flex min-h-full w-full flex-1 cursor-pointer flex-col items-center justify-center rounded-3xl px-4 py-20 text-center transition-[border-color,background-color,transform] focus-visible:ring-2 focus-visible:outline-hidden sm:px-12"
          to={emptyHref}
          replace
          preventScrollReset
          prefetch="intent"
          prefetchData
        >
          <EmptyQueueContent />
        </Link>
      );
    }

    return (
      <div className="panel-surface animate-fade-in flex min-h-full flex-1 flex-col items-center justify-center rounded-3xl px-4 py-20 text-center sm:px-12">
        <EmptyQueueContent />
      </div>
    );
  }

  // Only rows with controls need explicit positions and action callbacks.
  // The ordered list supplies the position of every other searchable row.
  const rows = playlistItems.map((item, index) => {
    const visible = index >= range.start && index < range.end;
    const active = visible || focusedItemId === item.id;
    return (
      <QueueRow
        key={item.id}
        item={item}
        position={active ? index + 1 : 0}
        total={playlistItems.length}
        visible={visible}
        focused={focusedItemId === item.id}
        instant={reducedMotion || !pageVisible}
        isVoting={votingPlaylistItemId === item.id}
        {...(active && onRemove && { onRemove })}
        {...(active && onVote && { onVote })}
        {...(isAdmin !== undefined && { isAdmin })}
      />
    );
  });

  return (
    <QueueFocus items={playlistItems} listRef={ref}>
      <ol
        ref={ref}
        aria-label="Upcoming songs"
        className="relative p-1 [overflow-anchor:none]"
        onFocusCapture={(event) => {
          const target = event.target as HTMLElement;
          const row = target.closest<HTMLElement>('[data-queue-row]');
          setFocusedItemId(row?.dataset.queueRow ?? null);
        }}
        onBlurCapture={(event) => {
          const target = event.relatedTarget;
          const row =
            target instanceof HTMLElement && ref.current?.contains(target)
              ? target.closest<HTMLElement>('[data-queue-row]')
              : null;
          setFocusedItemId(row?.dataset.queueRow ?? null);
        }}
      >
        {/* Drop stale projections and pending exits on either visibility edge.
          Only queue rows remount; the room session and players stay mounted. */}
        <LayoutGroup key={String(pageVisible)}>
          <AnimatePresence initial={false}>{rows}</AnimatePresence>
        </LayoutGroup>
      </ol>
    </QueueFocus>
  );
};

export const QueueList = React.memo(QueueListComponent);
