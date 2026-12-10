import { Link, useFetcher } from '@kasperrt/smolter/preact';
import { useRoomMessages } from '@vibes/api';
import type { PlaybackStateV2, PlaylistItem, RoomType } from '@vibes/models';
import {
  classNames,
  restrictionLabel,
  showToast,
  useChatTimeline,
  usePlaybackStore,
  useQueueStore,
  useRestrictionClock,
  useRoomStore,
} from '@vibes/shared';
import { useChatPreferenceStore } from '@vibes/shared/chatPreferenceStore';
import {
  Button,
  CloseIcon,
  loadMotionLayoutFeatures,
  Modal,
  NowPlayingPlaylistItem,
  PlaylistItemContextMenus,
  QueueList,
  ScrollButton,
  SearchIcon,
} from '@vibes/ui/web';
import { LazyMotion, m as motion } from 'framer-motion';
import React, {
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
} from 'preact/compat';
import { DesktopQueueList } from '../../../components/desktop/DesktopQueueList';
import {
  toolButton,
  toolIdle,
} from '../../../components/desktop/desktopStyles';
import { useDesktopUiStore } from '../../../stores/desktopUiStore';
import { useQueueScrollControls } from '../hooks/useQueueScrollControls';
import { useRoomPanel } from '../hooks/useRoomPanel';
import { useRoomQueueScroll } from '../hooks/useRoomQueueScroll';
import type { RoomActionData } from '../utils/actions/clientAction';
import { filterQueueItems } from '../utils/queueFilter';
import { PlaybackProgress } from './PlaybackProgress';
import { RoomGenerationStatus } from './RoomGenerationStatus';
import { RoomMembers } from './RoomMembers';
import { RoomModeration } from './RoomModeration';

const LazyChatConversation = lazy(async () => {
  const module = await import('@vibes/ui/web/components/ChatConversation');

  return {
    default: module.ChatConversation,
  };
});

interface RoomQueueProps {
  desktop?: boolean;
  listenerCount?: React.ReactNode;
  minimized?: boolean;
  roomId: string;
  chatOpen: boolean;
  isSSR: boolean;
  addPlaylistItemHref: string;
  isAdmin?: boolean;
  initialPlayback?: PlaybackStateV2;
  initialPlaylistItems?: PlaylistItem[];
  initialQueuedPlaylistItemCount?: number;
  isGenerating?: boolean;
  roomType: RoomType;
}

export const RoomQueue: React.FC<RoomQueueProps> = React.memo(
  ({
    desktop = false,
    listenerCount,
    minimized = false,
    roomId,
    chatOpen,
    isSSR,
    addPlaylistItemHref,
    isAdmin,
    initialPlayback,
    initialPlaylistItems,
    initialQueuedPlaylistItemCount,
    isGenerating = false,
    roomType,
  }: RoomQueueProps) => {
    const {
      href,
      panel,
      peopleOpen: membersOpen,
    } = useRoomPanel(roomId, minimized);
    const queueScrollRef = useRef<HTMLDivElement>(null);
    const queueVisible = !minimized && !chatOpen && !membersOpen;
    useRoomQueueScroll(queueScrollRef, queueVisible);
    const queueScroll = useQueueScrollControls(queueScrollRef, queueVisible);
    const chatPreference = useChatPreferenceStore((state) => state.enabled);
    // An explicit chat URL selects its surface during SSR and the first render.
    // The stored preference controls discovery, not an already-selected route.
    const chatEnabled = chatOpen || chatPreference;
    const restrictions = useRoomStore((state) =>
      state.room?.id === roomId ? state.members?.restrictions : undefined,
    );
    const userId = useRoomStore((state) => state.userId);
    const own = restrictions?.find((item) => item.userId === userId);
    const now = useRestrictionClock(restrictions);
    const label = restrictionLabel(own, now);
    const [dismissed, setDismissed] = useState('');
    const noticeKey = own ? `${own.action}/${own.redactedAt}` : '';
    const [target, setTarget] = useState<{
      userId: string;
      name: string;
      trigger: HTMLButtonElement;
    } | null>(null);
    const selectName = (
      id: string,
      name: string,
      trigger: HTMLButtonElement,
    ) => {
      setTarget({ userId: id, name, trigger });
    };
    const selectedRestriction = restrictions?.find(
      (item) => item.userId === target?.userId,
    );
    const chat = useChatTimeline(roomId, chatEnabled, restrictions);
    useEffect(() => {
      chat.selectChat(chatOpen && chatEnabled && !membersOpen);
    }, [chatOpen, chat.selectChat, chatEnabled, membersOpen]);
    const [chatError, setChatError] = useState('');
    const [chatConnected, setChatConnected] = useState(false);
    const chatFetcher = useFetcher<RoomActionData>();
    const pendingSend = useRef<((sent: boolean) => void) | null>(null);
    useRoomMessages(!isSSR && !minimized && chatEnabled ? roomId : undefined, {
      onConnecting: () => {
        setChatConnected(false);
        setChatError('');
      },
      onConnected: () => setChatConnected(true),
      onMessage: chat.receive,
      onError: (error) => setChatError(error ? 'Chat is reconnecting…' : ''),
    });
    useEffect(() => {
      if (chatFetcher.state !== 'idle' || !chatFetcher.data) return;

      pendingSend.current?.(!chatFetcher.data.error);
      pendingSend.current = null;
    }, [chatFetcher.state, chatFetcher.data]);
    useEffect(() => () => pendingSend.current?.(false), []);
    const sendMessage = (text: string) =>
      new Promise<boolean>((resolve) => {
        pendingSend.current = resolve;
        void chatFetcher.submit(
          {
            intent: 'sendMessage',
            text,
          },
          {
            action: `/${encodeURIComponent(roomId)}`,
            encType: 'application/json',
            method: 'post',
          },
        );
      });
    /* 1. Hooks */
    const voteFetcher = useFetcher<RoomActionData>();
    const removeFetcher = useFetcher<RoomActionData>();
    const playlistItems = useQueueStore((state) => state.playlistItems);
    const isHost = useRoomStore((state) =>
      Boolean(
        state.room?.mode === 'host' &&
          state.room.userId &&
          state.room.hostId === state.room.userId,
      ),
    );
    const [votingPlaylistItemId, setVotingPlaylistItemId] = useState<
      string | null
    >(null);

    // Granular store subscriptions
    const isPlayingFromStore = usePlaybackStore((state) => state.isPlaying);
    const roomMatches = useRoomStore((state) => state.room?.id === roomId);
    const useInitialSnapshot = isSSR || !roomMatches;

    /* 2. State & Computed */
    const isPlaying = useInitialSnapshot
      ? (initialPlayback?.isPlaying ?? false)
      : isPlayingFromStore;
    const displayPlaylistItems = useInitialSnapshot
      ? (initialPlaylistItems ?? [])
      : playlistItems;

    const currentPlaylistItemFromStore = usePlaybackStore(
      (state) => state.currentPlaylistItem,
    );
    const currentPlaylistItemData = useInitialSnapshot
      ? initialPlayback?.currentPlaylistItem
      : currentPlaylistItemFromStore;
    const visibleQueuedPlaylistItemCount = displayPlaylistItems.reduce(
      (count, playlistItem) =>
        count + Number(playlistItem.id !== currentPlaylistItemData?.id),
      0,
    );
    const queuedPlaylistItemCount =
      initialQueuedPlaylistItemCount ?? visibleQueuedPlaylistItemCount;
    const upcomingPlaylistItems = React.useMemo(
      () =>
        displayPlaylistItems.filter(
          (item) => item.id !== currentPlaylistItemData?.id,
        ),
      [displayPlaylistItems, currentPlaylistItemData?.id],
    );
    const [queueSearchOpen, setQueueSearchOpen] = useState(false);
    const [queueSearchQuery, setQueueSearchQuery] = useState('');
    const queueSearchInputRef = useRef<HTMLInputElement>(null);
    const queueSearchNonce = useDesktopUiStore(
      (state) => state.queueSearchNonce,
    );
    const lastQueueSearchNonce = useRef(queueSearchNonce);

    useEffect(() => {
      if (queueSearchNonce === lastQueueSearchNonce.current) return;
      lastQueueSearchNonce.current = queueSearchNonce;
      setQueueSearchOpen(true);
      const frame = window.requestAnimationFrame(() => {
        queueSearchInputRef.current?.focus();
        queueSearchInputRef.current?.select();
      });
      return () => window.cancelAnimationFrame(frame);
    }, [queueSearchNonce]);

    useEffect(() => {
      if (!roomId) return;
      setQueueSearchQuery('');
      setQueueSearchOpen(false);
    }, [roomId]);

    const trimmedQueueQuery = queueSearchQuery.trim();
    const filteredUpcomingItems = React.useMemo(
      () =>
        trimmedQueueQuery
          ? filterQueueItems(upcomingPlaylistItems, trimmedQueueQuery)
          : upcomingPlaylistItems,
      [trimmedQueueQuery, upcomingPlaylistItems],
    );

    useEffect(() => {
      if (trimmedQueueQuery && queueScrollRef.current) {
        queueScrollRef.current.scrollTop = 0;
      }
    }, [trimmedQueueQuery]);

    /* 3. Handlers */
    const handleVote = React.useCallback(
      (playlistItemId: string) => {
        if (label || votingPlaylistItemId) {
          return;
        }

        setVotingPlaylistItemId(playlistItemId);
        voteFetcher.submit(
          {
            intent: 'votePlaylistItem',
            playlistItemId,
          },
          {
            action: `/${encodeURIComponent(roomId)}`,
            encType: 'application/json',
            method: 'post',
          },
        );
      },
      [voteFetcher, votingPlaylistItemId, roomId, label],
    );

    const handleRemove = React.useCallback(
      (playlistItemId: string) => {
        removeFetcher.submit(
          {
            intent: 'removePlaylistItem',
            playlistItemId,
          },
          {
            action: `/${encodeURIComponent(roomId)}`,
            encType: 'application/json',
            method: 'post',
          },
        );
      },
      [removeFetcher, roomId],
    );

    useEffect(() => {
      if (
        voteFetcher.state !== 'idle' ||
        !voteFetcher.data ||
        !votingPlaylistItemId
      ) {
        return;
      }

      if (voteFetcher.data.error) {
        showToast(voteFetcher.data.error, 'error');
        setVotingPlaylistItemId(null);

        return;
      }

      showToast('Vote added. Queue updated.', 'success');
      setVotingPlaylistItemId(null);
    }, [voteFetcher.data, voteFetcher.state, votingPlaylistItemId]);

    const usersCount = useRoomStore((state) =>
      state.room?.id === roomId ? state.usersCount : null,
    );

    const content = (
      <>
        <div
          className={classNames(
            'flex min-h-0 min-w-0 flex-1 flex-col',
            desktop && 'h-full',
            !desktop &&
              'mt-6 lg:col-span-2 lg:mt-0 lg:h-full lg:rounded-2xl lg:border lg:border-theme lg:bg-theme-surface lg:p-3.5 lg:shadow-xs',
          )}
        >
          <div className="@container relative flex min-h-0 flex-1 flex-col">
            {/* Web Now Playing card + progress (on desktop these live in the bottom transport dock) */}
            {!desktop && currentPlaylistItemData && (
              <div className="mb-2 shrink-0">
                <NowPlayingPlaylistItem
                  statusClassName="px-1"
                  priority
                  {...(listenerCount != null && {
                    statusAside: (
                      <Link
                        to={href('people')}
                        replace
                        preventScrollReset
                        prefetch="intent"
                        prefetchData
                        aria-label="Show people in this room"
                        {...(membersOpen && { 'aria-current': 'page' })}
                        className={classNames(
                          'inline-flex min-h-8 cursor-pointer items-center rounded-full px-2 text-xs transition-colors hover:bg-theme-hover hover:text-theme focus-visible:outline-2 focus-visible:outline-secondary',
                          membersOpen
                            ? 'bg-theme-elevated text-theme'
                            : 'text-theme-muted',
                        )}
                      >
                        {listenerCount}
                      </Link>
                    ),
                  })}
                  isHost={isHost}
                  playlistItem={currentPlaylistItemData}
                  isPlaying={isPlaying}
                />

                <PlaybackProgress
                  durationMs={currentPlaylistItemData.duration * 1000}
                  isSSR={isSSR}
                />
              </div>
            )}

            {/* Up Next / Chat / People */}
            <div className="flex min-h-0 flex-1 flex-col">
              {desktop && (
                <>
                  <div className="flex h-11 shrink-0 items-center gap-1 pr-2 pl-4">
                    <h2 className="text-theme text-ui min-w-0 flex-1 truncate font-semibold">
                      {membersOpen && 'People'}
                      {chatOpen && !membersOpen && 'Chat'}
                      {!chatOpen && !membersOpen && 'Up Next'}
                      <span className="text-theme-subtle ml-1.5 font-normal tabular-nums">
                        {membersOpen && usersCount !== null && usersCount}
                        {!chatOpen &&
                          !membersOpen &&
                          (trimmedQueueQuery
                            ? `${filteredUpcomingItems.length} / ${queuedPlaylistItemCount}`
                            : queuedPlaylistItemCount)}
                      </span>
                    </h2>
                    <div
                      className={classNames(
                        'shrink-0',
                        (chatOpen || membersOpen) && 'invisible',
                      )}
                      {...((chatOpen || membersOpen) && {
                        inert: true,
                        'aria-hidden': true,
                      })}
                    >
                      <button
                        type="button"
                        aria-label={
                          queueSearchOpen
                            ? 'Close queue search'
                            : 'Find in queue'
                        }
                        aria-pressed={queueSearchOpen}
                        title="Find in queue (⌘F / Ctrl+F)"
                        onClick={() => {
                          if (queueSearchOpen) {
                            setQueueSearchQuery('');
                            setQueueSearchOpen(false);
                            return;
                          }
                          setQueueSearchOpen(true);
                          window.requestAnimationFrame(() => {
                            queueSearchInputRef.current?.focus();
                          });
                        }}
                        className={classNames(
                          toolButton,
                          queueSearchOpen
                            ? 'bg-theme-hover text-theme'
                            : toolIdle,
                          'size-7',
                        )}
                      >
                        <SearchIcon className="size-3.5" />
                      </button>
                    </div>
                    <button
                      type="button"
                      aria-label="Hide inspector"
                      title="Hide Inspector (⌥⌘0)"
                      onClick={() =>
                        useDesktopUiStore.getState().setInspectorOpen(false)
                      }
                      className={classNames(toolButton, toolIdle, 'size-7')}
                    >
                      <CloseIcon className="size-3.5" />
                    </button>
                  </div>
                  {!chatOpen && !membersOpen && queueSearchOpen && (
                    <div className="border-theme shrink-0 border-b px-3 pb-2.5">
                      <label className="border-theme bg-theme text-theme-muted focus-within:ring-secondary flex h-7 w-full items-center gap-1.5 rounded-md border px-2 focus-within:ring-2">
                        <SearchIcon className="size-3.5 shrink-0" />
                        <input
                          ref={queueSearchInputRef}
                          id="desktop-queue-search"
                          type="search"
                          aria-label={
                            roomType === 'WATCH'
                              ? 'Find video in queue'
                              : 'Find song in queue'
                          }
                          placeholder={
                            roomType === 'WATCH'
                              ? 'Find video in queue…'
                              : 'Find song in queue…'
                          }
                          value={queueSearchQuery}
                          onInput={(event) =>
                            setQueueSearchQuery(event.currentTarget.value)
                          }
                          onKeyDown={(event) => {
                            if (event.key === 'Escape') {
                              event.preventDefault();
                              setQueueSearchQuery('');
                              setQueueSearchOpen(false);
                            }
                          }}
                          className="text-theme placeholder:text-theme-subtle min-w-0 flex-1 bg-transparent text-xs outline-none"
                        />
                        <button
                          type="button"
                          aria-label={
                            queueSearchQuery
                              ? 'Clear queue search'
                              : 'Close queue search'
                          }
                          onClick={() => {
                            if (queueSearchQuery) {
                              setQueueSearchQuery('');
                              queueSearchInputRef.current?.focus();
                              return;
                            }
                            setQueueSearchOpen(false);
                          }}
                          className="text-theme-subtle hover:text-theme inline-flex size-4 shrink-0 items-center justify-center rounded"
                        >
                          <CloseIcon className="size-3" />
                        </button>
                      </label>
                    </div>
                  )}
                </>
              )}

              {isGenerating && <RoomGenerationStatus roomType={roomType} />}

              {!desktop && (
                <div className="mb-3 shrink-0 space-y-2.5">
                  <div className="flex items-center gap-2">
                    <h2 className="sr-only">Queue, chat and people</h2>
                    <nav
                      aria-label="Room panel"
                      className="border-theme bg-theme flex min-w-0 flex-1 items-center gap-1 rounded-xl border p-1"
                    >
                      <Link
                        {...(!chatOpen &&
                          !membersOpen && { 'aria-current': 'page' })}
                        to={href('', false)}
                        replace
                        preventScrollReset
                        prefetch="intent"
                        prefetchData
                        className={classNames(
                          'flex min-h-9 min-w-0 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2.5 text-xs font-medium transition-all duration-150 focus-visible:outline-2 focus-visible:outline-secondary',
                          !chatOpen && !membersOpen
                            ? 'bg-theme-elevated text-theme shadow-xs'
                            : 'text-theme-muted hover:text-theme',
                        )}
                      >
                        <span className="truncate">Up next</span>
                        <span className="text-theme-subtle tabular-nums">
                          {trimmedQueueQuery
                            ? `${filteredUpcomingItems.length}/${queuedPlaylistItemCount}`
                            : queuedPlaylistItemCount}
                        </span>
                      </Link>
                      {chatEnabled && (
                        <Link
                          {...(chatOpen &&
                            !membersOpen && { 'aria-current': 'page' })}
                          to={href('chat')}
                          replace
                          preventScrollReset
                          prefetch="intent"
                          prefetchData
                          className={classNames(
                            'flex min-h-9 min-w-0 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2.5 text-xs font-medium transition-all duration-150 focus-visible:outline-2 focus-visible:outline-secondary',
                            chatOpen && !membersOpen
                              ? 'bg-theme-elevated text-theme shadow-xs'
                              : 'text-theme-muted hover:text-theme',
                          )}
                        >
                          <span className="truncate">Chat</span>
                          {chat.unread > 0 && (
                            <span className="bg-primary text-on-primary rounded-full px-1.5 py-0.5 text-[10px] leading-none font-semibold tabular-nums">
                              {chat.unread}
                            </span>
                          )}
                        </Link>
                      )}
                      <Link
                        {...(membersOpen && { 'aria-current': 'page' })}
                        to={href('people')}
                        replace
                        preventScrollReset
                        prefetch="intent"
                        prefetchData
                        className={classNames(
                          'flex min-h-9 min-w-0 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2.5 text-xs font-medium transition-all duration-150 focus-visible:outline-2 focus-visible:outline-secondary',
                          membersOpen
                            ? 'bg-theme-elevated text-theme shadow-xs'
                            : 'text-theme-muted hover:text-theme',
                        )}
                      >
                        <span className="truncate">People</span>
                        {usersCount !== null && (
                          <span className="text-theme-subtle tabular-nums">
                            {usersCount}
                          </span>
                        )}
                      </Link>
                    </nav>
                    <div
                      className={classNames(
                        'shrink-0',
                        (chatOpen || membersOpen) && 'invisible',
                      )}
                      {...((chatOpen || membersOpen) && {
                        inert: true,
                        'aria-hidden': true,
                      })}
                    >
                      <button
                        type="button"
                        aria-label={
                          queueSearchOpen
                            ? 'Close queue search'
                            : 'Find in queue'
                        }
                        aria-pressed={queueSearchOpen}
                        title="Find in queue (⌘F / Ctrl+F)"
                        onClick={() => {
                          if (queueSearchOpen) {
                            setQueueSearchQuery('');
                            setQueueSearchOpen(false);
                            return;
                          }
                          setQueueSearchOpen(true);
                          window.requestAnimationFrame(() => {
                            queueSearchInputRef.current?.focus();
                          });
                        }}
                        className={classNames(
                          'border-theme inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border transition-colors focus-visible:outline-2 focus-visible:outline-secondary',
                          queueSearchOpen
                            ? 'bg-theme-elevated text-theme'
                            : 'bg-theme text-theme-muted hover:bg-theme-hover hover:text-theme',
                        )}
                      >
                        <SearchIcon className="size-4" />
                      </button>
                    </div>
                  </div>
                  {!chatOpen && !membersOpen && queueSearchOpen && (
                    <label className="border-theme bg-theme text-theme-muted focus-within:ring-secondary flex h-9 w-full items-center gap-2 rounded-xl border px-3 focus-within:ring-2">
                      <SearchIcon className="size-3.5 shrink-0" />
                      <input
                        ref={queueSearchInputRef}
                        id="web-queue-search"
                        type="search"
                        aria-label={
                          roomType === 'WATCH'
                            ? 'Find video in queue'
                            : 'Find song in queue'
                        }
                        placeholder={
                          roomType === 'WATCH'
                            ? 'Find video in queue…'
                            : 'Find song in queue…'
                        }
                        value={queueSearchQuery}
                        onInput={(event) =>
                          setQueueSearchQuery(event.currentTarget.value)
                        }
                        onKeyDown={(event) => {
                          if (event.key === 'Escape') {
                            event.preventDefault();
                            setQueueSearchQuery('');
                            setQueueSearchOpen(false);
                          }
                        }}
                        className="text-theme placeholder:text-theme-subtle min-w-0 flex-1 bg-transparent text-xs outline-none"
                      />
                      <button
                        type="button"
                        aria-label={
                          queueSearchQuery
                            ? 'Clear queue search'
                            : 'Close queue search'
                        }
                        onClick={() => {
                          if (queueSearchQuery) {
                            setQueueSearchQuery('');
                            queueSearchInputRef.current?.focus();
                            return;
                          }
                          setQueueSearchOpen(false);
                        }}
                        className="text-theme-subtle hover:text-theme inline-flex size-5 shrink-0 items-center justify-center rounded"
                      >
                        <CloseIcon className="size-3.5" />
                      </button>
                    </label>
                  )}
                </div>
              )}
              <div
                className={classNames(
                  'relative min-h-0 flex-1 flex flex-col',
                  !desktop && membersOpen && 'overflow-y-auto px-1 py-1',
                  desktop && membersOpen && 'overflow-y-auto px-3 py-2',
                  desktop && chatOpen && !membersOpen && 'p-2',
                  !desktop &&
                    (chatOpen ||
                      membersOpen ||
                      queuedPlaylistItemCount === 0) &&
                    'min-h-64 lg:min-h-0',
                )}
              >
                {membersOpen && (
                  <RoomMembers roomId={roomId} now={now} onName={selectName} />
                )}
                {chatOpen && !membersOpen && (
                  <div className="flex min-h-0 flex-1 flex-col">
                    <Suspense
                      fallback={
                        <div
                          className="panel-surface text-theme-muted flex flex-1 items-center justify-center rounded-2xl p-4"
                          role="status"
                        >
                          Loading chat...
                        </div>
                      }
                    >
                      <LazyChatConversation
                        compact={desktop}
                        restriction={label}
                        onName={selectName}
                        loading={!chatConnected && !chatError}
                        messages={chat.messages}
                        active={chatOpen && !isSSR}
                        onSend={sendMessage}
                        sending={chatFetcher.state !== 'idle'}
                        error={chatFetcher.data?.error || chatError}
                      />
                    </Suspense>
                  </div>
                )}
                {!chatOpen && !membersOpen && desktop && (
                  <div
                    ref={queueScrollRef}
                    className={classNames(
                      'min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 py-1.5 [scrollbar-gutter:stable]',
                      queuedPlaylistItemCount === 0 && 'flex flex-1 flex-col',
                    )}
                  >
                    <DesktopQueueList
                      playingId={currentPlaylistItemData?.id ?? null}
                      playlistItems={filteredUpcomingItems}
                      scrollRef={queueScrollRef}
                      itemLabel={roomType === 'WATCH' ? 'video' : 'song'}
                      isAdmin={isAdmin}
                      votingPlaylistItemId={votingPlaylistItemId}
                      filtered={Boolean(trimmedQueueQuery)}
                      onClearFilter={() => setQueueSearchQuery('')}
                      onRemove={handleRemove}
                      onAdd={() =>
                        window.dispatchEvent(
                          new CustomEvent('zoff-command', { detail: 'add' }),
                        )
                      }
                      {...(!label && { onVote: handleVote })}
                    />

                    {queuedPlaylistItemCount >
                      visibleQueuedPlaylistItemCount && (
                      <p
                        className="text-theme-muted py-4 text-center text-sm"
                        role="status"
                      >
                        Connecting to load the rest of the queue…
                      </p>
                    )}
                  </div>
                )}
                {!chatOpen && !membersOpen && !desktop && (
                  <motion.div
                    layoutScroll
                    ref={queueScrollRef}
                    className={classNames(
                      'min-h-0 flex-1 overflow-y-auto overscroll-contain scroll-mt-24 scroll-mb-24 pb-24 [scrollbar-gutter:stable] lg:pb-0',
                      queuedPlaylistItemCount === 0 && 'flex flex-1 flex-col',
                    )}
                  >
                    <PlaylistItemContextMenus
                      key={roomId}
                      action="vote"
                      label={
                        roomType === 'WATCH'
                          ? 'Vote for video'
                          : 'Vote for song'
                      }
                    >
                      {trimmedQueueQuery &&
                        filteredUpcomingItems.length === 0 && (
                          <div className="border-theme bg-theme flex flex-col items-center justify-center gap-3 rounded-2xl border px-4 py-10 text-center">
                            <p className="text-theme-muted text-sm">
                              No queued{' '}
                              {roomType === 'WATCH' ? 'videos' : 'songs'} match
                              “{trimmedQueueQuery}”.
                            </p>
                            <Button
                              variant="tertiary"
                              size="small"
                              onClick={() => setQueueSearchQuery('')}
                            >
                              Clear search
                            </Button>
                          </div>
                        )}
                      {(!trimmedQueueQuery ||
                        filteredUpcomingItems.length > 0) && (
                        <QueueList
                          playlistItems={filteredUpcomingItems}
                          roomId={roomId}
                          {...(!label && { onVote: handleVote })}
                          onRemove={handleRemove}
                          emptyHref={addPlaylistItemHref}
                          isAdmin={isAdmin}
                          votingPlaylistItemId={votingPlaylistItemId}
                        />
                      )}
                    </PlaylistItemContextMenus>

                    {queuedPlaylistItemCount >
                      visibleQueuedPlaylistItemCount && (
                      <p
                        className="text-theme-muted py-4 text-center text-sm"
                        role="status"
                      >
                        Connecting to load the rest of the queue…
                      </p>
                    )}
                  </motion.div>
                )}
                {queueVisible && panel === '' && (
                  <>
                    {queueScroll.visible.top && (
                      <div className="pointer-events-none fixed top-24 left-1/2 z-20 -translate-x-1/2 lg:absolute lg:top-3">
                        <ScrollButton
                          direction="top"
                          onClick={() => queueScroll.scrollTo('top')}
                        />
                      </div>
                    )}
                    {queueScroll.visible.bottom && (
                      <div className="pointer-events-none fixed bottom-24 left-1/2 z-20 -translate-x-1/2 lg:absolute lg:bottom-3">
                        <ScrollButton
                          direction="bottom"
                          onClick={() => queueScroll.scrollTo('bottom')}
                        />
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
        {target && (
          <RoomModeration
            key={target.userId}
            now={now}
            roomId={roomId}
            canModerate={Boolean(isAdmin && userId && userId !== target.userId)}
            target={target}
            {...(selectedRestriction && { restriction: selectedRestriction })}
            onClose={() => setTarget(null)}
          />
        )}
        {label && noticeKey !== dismissed && (
          <Modal
            size="sm"
            isOpen
            ariaLabelledBy="room-restriction-title"
            onClose={() => setDismissed(noticeKey)}
          >
            <h2 className="text-xl font-bold" id="room-restriction-title">
              {own?.action === 'ban'
                ? 'Banned from participating'
                : 'You have been timed out'}
            </h2>
            <p className="my-4">
              You can keep listening. Chat, votes, skip votes and hosting are
              disabled{' '}
              {own?.action === 'ban'
                ? 'until a room admin lifts the ban.'
                : 'for five minutes.'}
            </p>
            <Button onClick={() => setDismissed(noticeKey)}>Got it</Button>
          </Modal>
        )}
      </>
    );

    if (desktop) return content;

    return (
      <LazyMotion features={loadMotionLayoutFeatures}>{content}</LazyMotion>
    );
  },
);
