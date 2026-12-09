import type { PlaylistItem } from '@vibes/models';
import {
  classNames,
  getProviderItemUrl,
  safeWrapAsync,
  showToast,
} from '@vibes/shared';
import { formatPlaybackSeconds } from '@vibes/ui/shared';
import {
  PlaylistItemArtwork,
  ProviderAttributionMark,
  TrashIcon,
  VoteIcon,
} from '@vibes/ui/web';
import React, {
  type RefObject,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'preact/compat';
import {
  type NativeMenuItem,
  popupMenu,
  separator,
} from '../../utils/desktopBridge';
import { focusRing } from './desktopStyles';
import { QueueTrackTitle } from './QueueTrackTitle';

interface DesktopQueueListProps {
  playingId: string | null;
  playlistItems: PlaylistItem[];
  scrollRef?: RefObject<HTMLDivElement | null>;
  itemLabel: 'song' | 'video';
  isAdmin?: boolean;
  votingPlaylistItemId: string | null;
  filtered?: boolean;
  onClearFilter?: () => void;
  onVote?: (id: string) => void;
  onRemove: (id: string) => void;
  onAdd: () => void;
}

const ROW_HEIGHT = 58;
const OVERSCAN = 6;
const DEFAULT_VIEWPORT_HEIGHT = 640;
const providerName = { youtube: 'YouTube', soundcloud: 'SoundCloud' } as const;

/**
 * Up Next as a virtualized Mac track list: renders only the rows inside the
 * scroll viewport plus a small overscan buffer, keeping DOM node count and
 * decoded thumbnail memory flat even for 500+ song queues.
 */
export const DesktopQueueList = React.memo(function DesktopQueueList({
  playlistItems,
  playingId,
  scrollRef,
  itemLabel,
  isAdmin = false,
  votingPlaylistItemId,
  filtered = false,
  onClearFilter,
  onVote,
  onRemove,
  onAdd,
}: DesktopQueueListProps) {
  const [range, setRange] = useState({ start: 0, end: 24 });
  const total = playlistItems.length;

  const head = playlistItems[0];
  const previousHead = useRef(head);
  const [departing, setDeparting] = useState<PlaylistItem | null>(null);
  const exitRow = useRef<HTMLLIElement>(null);

  useLayoutEffect(() => {
    const previous = previousHead.current;
    previousHead.current = head;
    if (!previous || previous.id !== playingId || previous.id === head?.id)
      return;
    const scroller = scrollRef?.current;
    if (
      !scroller ||
      scroller.scrollTop >= ROW_HEIGHT ||
      filtered ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    )
      return;
    setDeparting(previous);
  }, [head, playingId, filtered, scrollRef]);

  const showExit = Boolean(
    departing && departing.id === playingId && range.start === 0 && !filtered,
  );
  useLayoutEffect(() => {
    if (!departing) return;
    const row = exitRow.current;
    const list = row?.parentElement;
    if (!showExit || !row || !list) {
      setDeparting(null);
      return;
    }
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const fadeMs = 96;
    const fade = row.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: fadeMs,
      fill: 'forwards',
    });
    // Lay out the remaining tracks once at their final positions. Move their
    // common layer after the fade rather than resizing the row on every frame.
    const slide = list.animate(
      [
        { transform: `translate3d(0, ${ROW_HEIGHT}px, 0)` },
        { transform: 'translate3d(0, 0, 0)' },
      ],
      { delay: fadeMs, duration: 204, easing: 'ease-out', fill: 'both' },
    );
    const finish = () => setDeparting(null);
    slide.onfinish = finish;
    motion.addEventListener('change', finish);
    return () => {
      slide.onfinish = null;
      slide.cancel();
      fade.cancel();
      motion.removeEventListener('change', finish);
    };
  }, [departing, showExit]);

  useEffect(() => {
    const scroller = scrollRef?.current;
    if (!scroller || total === 0) return;

    let frame = 0;
    const measure = () => {
      frame = 0;
      const top = scroller.scrollTop;
      const height = scroller.clientHeight || DEFAULT_VIEWPORT_HEIGHT;
      const start = Math.max(0, Math.floor(top / ROW_HEIGHT) - OVERSCAN);
      const visibleCount = Math.ceil(height / ROW_HEIGHT) + OVERSCAN * 2;
      const end = Math.min(total, start + visibleCount);

      setRange((prev) =>
        prev.start === start && prev.end === end ? prev : { start, end },
      );
    };

    const schedule = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(measure);
    };

    measure();
    scroller.addEventListener('scroll', schedule, { passive: true });
    const observer = new ResizeObserver(schedule);
    observer.observe(scroller);

    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      scroller.removeEventListener('scroll', schedule);
      observer.disconnect();
    };
  }, [scrollRef, total]);

  const start = Math.min(range.start, total);
  const end = Math.min(Math.max(range.end, start), total);
  const visibleItems = useMemo(
    () => playlistItems.slice(start, end),
    [playlistItems, start, end],
  );
  const topSpacer = start * ROW_HEIGHT;
  const bottomSpacer = Math.max(0, (total - end) * ROW_HEIGHT);

  if (total === 0 && !showExit) {
    if (filtered) {
      return (
        <div className="flex flex-1 flex-col items-center justify-center px-6 py-12 text-center">
          <p className="text-theme text-ui font-medium">
            No matching {itemLabel}s
          </p>
          <p className="text-theme-muted mt-1 text-xs">
            Try a different title or artist in this queue.
          </p>
          {onClearFilter && (
            <button
              type="button"
              onClick={onClearFilter}
              className={classNames(
                'mt-3 rounded text-xs font-medium text-pink-700 hover:underline dark:text-primary-light',
                focusRing,
              )}
            >
              Clear filter
            </button>
          )}
        </div>
      );
    }

    return (
      <div className="flex flex-1 flex-col items-center justify-center px-6 py-12 text-center">
        <p className="text-theme text-ui font-medium">Nothing up next</p>
        <p className="text-theme-muted mt-1 text-xs">
          Add a {itemLabel} and it plays after this one.
        </p>
        <button
          type="button"
          onClick={onAdd}
          className={classNames(
            'mt-3 rounded text-xs font-medium text-pink-700 hover:underline dark:text-primary-light',
            focusRing,
          )}
        >
          Add {itemLabel === 'video' ? 'Videos' : 'Songs'}… ⌘K
        </button>
      </div>
    );
  }

  return (
    <ol
      className="relative"
      aria-label={`Up next, ${total} ${itemLabel}s`}
      style={{
        '--queue-row-height': `${ROW_HEIGHT}px`,
        paddingTop: `${topSpacer}px`,
        paddingBottom: `${bottomSpacer}px`,
      }}
    >
      {showExit && departing && (
        <DesktopQueueRow
          key={departing.id}
          exitRef={exitRow}
          item={departing}
          position={1}
          total={total}
          isAdmin={isAdmin}
          isVoting={false}
          onRemove={onRemove}
        />
      )}
      {visibleItems.map((item, offset) => {
        const index = start + offset;
        return (
          <DesktopQueueRow
            key={item.id}
            item={item}
            position={index + 1}
            total={total}
            isAdmin={isAdmin}
            isVoting={votingPlaylistItemId === item.id}
            onRemove={onRemove}
            {...(onVote && { onVote })}
          />
        );
      })}
    </ol>
  );
});

interface DesktopQueueRowProps {
  exitRef?: RefObject<HTMLLIElement | null>;
  item: PlaylistItem;
  position: number;
  total: number;
  isAdmin: boolean;
  isVoting: boolean;
  onVote?: (id: string) => void;
  onRemove: (id: string) => void;
}

const DesktopQueueRow = React.memo(function DesktopQueueRow({
  item,
  exitRef,
  position,
  total,
  isAdmin,
  isVoting,
  onVote,
  onRemove,
}: DesktopQueueRowProps) {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const readingTitle = hovered || focused;
  const staticTitle =
    readingTitle &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const voteCount = item.voteCount || 0;
  const providerUrl = getProviderItemUrl(
    item.sourceType,
    item.sourceId,
    item.providerUrl,
  );

  const openMenu = async (event: MouseEvent) => {
    event.preventDefault();
    const items: NativeMenuItem[] = [
      { id: 'vote', label: 'Vote Up', enabled: Boolean(onVote) && !isVoting },
      separator,
      ...(providerUrl
        ? [
            {
              id: 'open',
              label: `Open in ${providerName[item.sourceType]}`,
            },
            { id: 'copy', label: `Copy ${providerName[item.sourceType]} Link` },
          ]
        : []),
      ...(isAdmin
        ? [separator, { id: 'remove', label: 'Remove from Queue' }]
        : []),
    ];
    const chosen = await popupMenu(items, {
      x: event.clientX,
      y: event.clientY,
    });
    if (chosen === 'vote') onVote?.(item.id);
    if (chosen === 'remove') onRemove(item.id);
    if (chosen === 'open' && providerUrl) window.open(providerUrl, '_blank');
    if (chosen === 'copy' && providerUrl) {
      const [err] = await safeWrapAsync(
        navigator.clipboard.writeText(providerUrl),
      );
      if (!err) showToast('Link copied', 'success');
    }
  };

  const canVote = Boolean(onVote) && !isVoting;

  return (
    <li
      ref={exitRef}
      {...(exitRef && { inert: true, 'aria-hidden': true })}
      data-queue-row={item.id}
      aria-posinset={position}
      aria-setsize={total}
      className={classNames(
        'desktop-queue-row group',
        exitRef
          ? 'pointer-events-none absolute inset-x-0 bottom-full'
          : 'relative',
        canVote && 'cursor-pointer',
      )}
      onPointerEnter={(event) => setHovered(event.pointerType !== 'touch')}
      onPointerLeave={() => setHovered(false)}
      onFocusIn={() => setFocused(true)}
      onFocusOut={(event) =>
        setFocused(
          event.relatedTarget instanceof Node &&
            event.currentTarget.contains(event.relatedTarget),
        )
      }
      onContextMenu={(event) => void openMenu(event)}
      title={
        staticTitle
          ? item.title
          : item.addedBy
            ? `Added by ${item.addedBy}`
            : ''
      }
    >
      <PlaylistItemArtwork
        thumbnailUrl={item.thumbnailUrl}
        width={42}
        height={42}
        loading="lazy"
        fetchPriority="low"
        className="border-theme size-10.5 shrink-0 rounded-md border object-cover"
      />
      <div className="min-w-0 flex-1">
        <QueueTrackTitle
          key={item.title}
          title={item.title}
          active={readingTitle}
        />
        <div className="text-theme-muted text-caption mt-0.5 flex min-w-0 items-center gap-1 leading-tight">
          <span className="min-w-0 truncate">
            {item.publisher || 'Unknown Artist'}
          </span>
          {item.duration > 0 && (
            <>
              <span aria-hidden="true" className="text-theme-subtle shrink-0">
                ·
              </span>
              <span className="text-theme-subtle shrink-0 tabular-nums">
                {formatPlaybackSeconds(item.duration)}
              </span>
            </>
          )}
          <span aria-hidden="true" className="text-theme-subtle shrink-0">
            ·
          </span>
          <ProviderAttributionMark
            className="relative z-10 shrink-0 px-0 py-0"
            provider={item.sourceType}
            title={item.title}
            variant="text"
            {...(providerUrl && { href: providerUrl })}
          />
        </div>
      </div>
      <div
        className={
          readingTitle || voteCount > 0
            ? 'flex shrink-0 flex-row-reverse items-center gap-1'
            : 'contents'
        }
      >
        <button
          type="button"
          disabled={!canVote}
          onClick={() => onVote?.(item.id)}
          aria-label={`Vote for ${item.title}, ${voteCount} ${voteCount === 1 ? 'vote' : 'votes'}`}
          title={staticTitle ? item.title : ''}
          className={classNames(
            'inline-flex h-6 min-w-6 shrink-0 items-center justify-center gap-1 rounded-md px-1.5 text-caption leading-none tabular-nums transition-colors after:absolute after:inset-0 disabled:cursor-default',
            focusRing,
            voteCount > 0 && 'text-teal-800 dark:text-secondary',
            voteCount === 0 &&
              'text-theme-subtle opacity-0 group-focus-within:opacity-100 group-hover:opacity-100',
            voteCount === 0 &&
              !readingTitle &&
              'absolute inset-0 h-full w-full',
            onVote && 'hover:bg-secondary/15',
            isVoting && 'motion-safe:animate-pulse',
          )}
        >
          <VoteIcon className="size-3" />
          {voteCount > 0 && voteCount}
        </button>
        {isAdmin && (
          <button
            type="button"
            onClick={() => onRemove(item.id)}
            aria-label={`Remove ${item.title} from queue`}
            title="Remove from queue"
            className={classNames(
              'text-theme-subtle hover:bg-error/12 hover:text-error relative z-10 hidden size-6 shrink-0 items-center justify-center rounded-md transition-colors group-focus-within:inline-flex group-hover:inline-flex',
              focusRing,
            )}
          >
            <TrashIcon className="size-3.5" />
          </button>
        )}
      </div>
    </li>
  );
});
