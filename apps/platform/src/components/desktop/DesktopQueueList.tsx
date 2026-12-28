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
import { isDesktopShell } from '../../root/clientRootData';
import {
  desktopShortcut,
  type NativeMenuItem,
  popupMenu,
  separator,
} from '../../utils/desktopBridge';
import { focusRing } from './desktopStyles';
import { QueueTrackTitle } from './QueueTrackTitle';
import { rowWindow } from './rowWindow';
import { QUEUE_ROW_HEIGHT, useQueueAdvance } from './useQueueAdvance';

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

const DEFAULT_VIEWPORT_HEIGHT = 640;
const QUEUE_OVERSCAN = 4;
const emptyRange = { start: 0, end: 0 };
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
  const total = playlistItems.length;
  const [{ range, artwork }, setViewport] = useState(() => {
    // The list reserves its full height. Measure the desktop inspector
    // before the first paint, before starting requests for any covers.
    if (scrollRef && isDesktopShell()) {
      return { range: emptyRange, artwork: emptyRange };
    }
    const initial = rowWindow(
      0,
      DEFAULT_VIEWPORT_HEIGHT,
      QUEUE_ROW_HEIGHT,
      total,
    );
    return { range: initial, artwork: initial };
  });

  const { outgoing, exitRow } = useQueueAdvance(
    playlistItems[0],
    playingId,
    scrollRef,
    range.start === 0 && !filtered,
  );

  useLayoutEffect(() => {
    const scroller = scrollRef?.current;
    if (!scroller || total === 0) return;

    let frame = 0;
    let settled = 0;
    let lastTop = scroller.scrollTop;
    let lastTime = performance.now();
    const measure = () => {
      frame = 0;
      const top = scroller.scrollTop;
      const height = scroller.clientHeight;
      const now = performance.now();
      const speed = Math.abs(top - lastTop) / Math.max(1, now - lastTime);
      lastTop = top;
      lastTime = now;
      // WebKit caches decoded covers well after their rows disappear.
      // Keep existing covers, but skip new decodes during a fast fling.
      const fast = speed > QUEUE_ROW_HEIGHT / 16;
      setViewport((prev) => {
        const range = height
          ? rowWindow(
              top,
              height,
              QUEUE_ROW_HEIGHT,
              total,
              prev.range,
              QUEUE_OVERSCAN,
            )
          : emptyRange;
        const artwork = fast ? prev.artwork : range;
        if (prev.range === range && prev.artwork === artwork) return prev;
        return { range, artwork };
      });
      window.clearTimeout(settled);
      if (fast) {
        settled = window.setTimeout(() => {
          setViewport((prev) =>
            prev.range === prev.artwork
              ? prev
              : { range: prev.range, artwork: prev.range },
          );
        }, 80);
      }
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
      window.clearTimeout(settled);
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
  const listRef = useRef<HTMLOListElement>(null);
  useVoteReorder(listRef, visibleItems, start);
  const topSpacer = start * QUEUE_ROW_HEIGHT;
  // The departing row is absolutely positioned and takes no space.
  const listHeight = total * QUEUE_ROW_HEIGHT;

  if (total === 0 && !outgoing) {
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
          Add {itemLabel === 'video' ? 'Videos' : 'Songs'}…{' '}
          {desktopShortcut('⌘K')}
        </button>
      </div>
    );
  }

  return (
    <ol
      ref={listRef}
      className="relative"
      aria-label={`Up next, ${total} ${itemLabel}s`}
      style={{
        '--queue-row-height': `${QUEUE_ROW_HEIGHT}px`,
        paddingTop: `${topSpacer}px`,
        // An explicit height (not bottom padding) keeps the scroll height
        // fixed while rows are swapped, so WebKit never clamps the scroll
        // position mid-render and scrolling reaches the real bottom.
        height: `${listHeight}px`,
      }}
    >
      {outgoing && (
        <DesktopQueueRow
          key={outgoing.id}
          exitRef={exitRow}
          item={outgoing}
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
            deferArtwork={index < artwork.start || index >= artwork.end}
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
  deferArtwork?: boolean;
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
  deferArtwork = false,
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
  const bump = useVoteBump(voteCount);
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
      {deferArtwork && (
        <span
          aria-hidden="true"
          className="bg-theme-hover size-10.5 shrink-0 rounded-md"
        />
      )}
      {!deferArtwork && (
        <PlaylistItemArtwork
          thumbnailUrl={item.thumbnailUrl}
          width={42}
          height={42}
          loading="lazy"
          fetchPriority="low"
          className="border-theme size-10.5 shrink-0 rounded-md border object-cover"
        />
      )}
      <div className="min-w-0 flex-1">
        <QueueTrackTitle title={item.title} active={readingTitle} />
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
        className={classNames(
          readingTitle || voteCount > 0
            ? 'flex shrink-0 flex-row-reverse items-center gap-1'
            : 'contents',
        )}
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
          <span className="relative inline-flex items-center gap-1">
            <span
              key={`icon-${bump}`}
              className={classNames(bump > 0 && 'desktop-vote-hop')}
            >
              <VoteIcon className="size-3" />
            </span>
            {voteCount > 0 && (
              <span
                key={`count-${bump}`}
                className={classNames(bump > 0 && 'desktop-vote-pop')}
              >
                {voteCount}
              </span>
            )}
            {bump > 0 && (
              <span
                key={`plus-${bump}`}
                aria-hidden="true"
                className="desktop-vote-float dark:text-secondary text-teal-800"
              >
                +1
              </span>
            )}
          </span>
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

/** Increments whenever the row gains votes, to replay the vote animation. */
function useVoteBump(voteCount: number) {
  const previous = useRef(voteCount);
  const [bump, setBump] = useState(0);

  useEffect(() => {
    if (voteCount > previous.current) setBump((current) => current + 1);
    previous.current = voteCount;
  }, [voteCount]);

  return bump;
}

/**
 * Slides rows to their new places when votes reorder the queue. Only a pure
 * reorder of the same rows animates; advancing, adding and scrolling change
 * the set of rows and are left to their own motion.
 */
function useVoteReorder(
  listRef: RefObject<HTMLOListElement | null>,
  items: PlaylistItem[],
  start: number,
) {
  const previous = useRef({ items, start });

  useLayoutEffect(() => {
    const before = previous.current;
    previous.current = { items, start };
    if (
      before.start !== start ||
      before.items.length !== items.length ||
      items.every((item, index) => item.id === before.items[index]?.id)
    )
      return;

    // Rows are fixed height. Reading offsetTop after each virtual window
    // change forced a synchronous layout during scrolling.
    const oldIndex = new Map(
      before.items.map((item, index) => [item.id, index]),
    );
    const list = listRef.current;
    if (
      !list ||
      !items.every((item) => oldIndex.has(item.id)) ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    )
      return;

    const rows = list.querySelectorAll<HTMLLIElement>(
      'li[data-queue-row]:not([inert])',
    );
    rows.forEach((row, index) => {
      const from = oldIndex.get(row.dataset.queueRow ?? '');
      if (from === undefined || from === index) return;
      const delta = (from - index) * QUEUE_ROW_HEIGHT;
      row.animate(
        [
          { transform: `translate3d(0, ${delta}px, 0)` },
          { transform: 'translate3d(0, 0, 0)' },
        ],
        { duration: 320, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' },
      );
    });
  }, [listRef, items, start]);
}
