import { classNames, getProviderItemUrl } from '@vibes/shared';
import { usePersistentPlayerStore } from '@vibes/shared/room-library';
import { useRequestSignal } from '@vibes/shared/use-request';
import { getRoomLabels } from '@vibes/ui/shared';
import {
  CloseIcon,
  LibraryIcon,
  NavigationLink as Link,
  PreviewPlayer,
  ProviderAttributionMark,
  roomTone,
  usePersistentPlayerVolume,
} from '@vibes/ui/web';
import { useCallback, useEffect, useState } from 'preact/compat';
import { useWindowLocation } from '../hooks/useWindowLocation';
import { readPreview } from '../requests/playbacks';
import { useDesktopUiStore } from '../stores/desktopUiStore';
import {
  type PreviewRoom,
  useRoomPreviewStore,
} from '../stores/roomPreviewStore';
import { focusRing, toolButton, toolIdle } from '../utils/desktopStyles';
import { currentRoomId } from '../utils/navigation';
import { playbackPositionMs, type RoomPlayback } from '../utils/roomPlayback';

/**
 * Quick Look for rooms: hear and see what a room is playing right now through
 * the provider's own player, without joining it. Space or Esc closes it.
 */
export function RoomPreviewPanel() {
  const location = useWindowLocation();
  const room = useRoomPreviewStore((state) => state.room);
  const close = useRoomPreviewStore((state) => state.close);
  const activeRoomId = usePersistentPlayerStore((state) => state.activeRoomId);
  const floatingRoom = useDesktopUiStore((state) => state.floatingRoom);
  const hasMiniPlayer = Boolean(activeRoomId && !floatingRoom);
  const inRoom = Boolean(currentRoomId(location.pathname));

  useEffect(() => {
    if (inRoom && room) close();
  }, [close, inRoom, room]);

  if (!room || inRoom) return null;

  return (
    <PreviewContent key={room.id} room={room} hasMiniPlayer={hasMiniPlayer} />
  );
}

interface PreviewContentProps {
  room: PreviewRoom;
  hasMiniPlayer: boolean;
}

function PreviewContent({ room, hasMiniPlayer }: PreviewContentProps) {
  const close = useRoomPreviewStore((state) => state.close);
  const { volume } = usePersistentPlayerVolume();
  const [cancel, start] = useRequestSignal();
  const [entry, setEntry] = useState<RoomPlayback | null>();
  const pending = entry === undefined;
  const item = entry?.playback.currentPlaylistItem ?? null;
  const isPlaying = entry?.playback.isPlaying ?? room.isPlaying ?? true;
  const labels = getRoomLabels(room.roomType);
  const providerUrl = item
    ? getProviderItemUrl(item.sourceType, item.sourceId, item.providerUrl)
    : null;
  const refresh = useCallback(async () => {
    const signal = start();
    setEntry(undefined);
    const data = await readPreview(room.id, signal);
    if (!signal.aborted) setEntry(data);
  }, [room.id, start]);
  useEffect(() => {
    void refresh();
    return cancel;
  }, [refresh, cancel]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
    };
    document.addEventListener('keydown', onKey);

    return () => document.removeEventListener('keydown', onKey);
  }, [close]);

  return (
    <aside
      aria-label={`Preview of ${room.name}`}
      className={classNames(
        'border-theme bg-theme-elevated fixed bottom-5 z-50 overflow-hidden rounded-xl border shadow-2xl',
        hasMiniPlayer
          ? 'desktop-preview-panel-offset w-96 max-w-[calc(100vw-2rem)]'
          : 'desktop-preview-panel w-104 max-w-[calc(100vw-2rem)] -translate-x-1/2',
      )}
    >
      <header className="flex h-11 items-center gap-2.5 pr-1.5 pl-3">
        <span
          aria-hidden="true"
          className={classNames(
            'flex size-6 shrink-0 items-center justify-center rounded-md',
            roomTone(room.roomType),
          )}
        >
          <LibraryIcon
            name={room.roomType === 'WATCH' ? 'watch' : 'music'}
            className="size-3.5"
          />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-pixel text-theme truncate text-xs normal-case">
            {room.name}
          </p>
          <p className="text-theme-muted text-caption leading-tight">
            Previewing · you haven’t joined
          </p>
        </div>
        <button
          type="button"
          aria-label="Stop preview"
          title="Stop preview (Esc)"
          onClick={close}
          className={classNames(toolButton, toolIdle)}
        >
          <CloseIcon className="size-3.5" />
        </button>
      </header>

      {/* The official player stays fully visible: 416 × 234, above 200 × 200. */}
      <div className="aspect-video w-full bg-black">
        {item && entry && (
          <PreviewPlayer
            key={item.id}
            playlistItem={item}
            startMs={playbackPositionMs(entry)}
            volume={volume}
            className="size-full"
            onEnded={refresh}
            onError={refresh}
          />
        )}
        {!entry && pending && (
          <div className="relative flex size-full items-center justify-center">
            {item?.thumbnailUrl && (
              <img
                src={item.thumbnailUrl}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 size-full object-cover opacity-45"
              />
            )}
            <span className="relative size-5 animate-spin rounded-full border-2 border-white/25 border-t-white" />
          </div>
        )}
        {!pending && !item && (
          <div className="flex size-full flex-col items-center justify-center gap-1 px-8 text-center">
            <p className="font-pixel text-xs text-white normal-case">
              {entry ? 'Nothing is playing' : 'Preview unavailable'}
            </p>
            <p className="text-xs text-white/70">
              {entry
                ? `Join to add the first ${labels.item}.`
                : 'This room can’t be previewed. Join it to listen.'}
            </p>
          </div>
        )}
      </div>

      <footer className="flex items-center gap-3 px-3 py-2.5">
        <div className="min-w-0 flex-1">
          {item && (
            <>
              <p
                title={item.title}
                className="text-theme truncate text-xs font-medium"
              >
                {item.title}
              </p>
              <p className="text-theme-muted text-caption truncate">
                {item.publisher || 'Unknown artist'}
                {!isPlaying && ' · Paused in room'}
              </p>
            </>
          )}
        </div>
        {item && (
          <ProviderAttributionMark
            provider={item.sourceType}
            title={item.title}
            {...(providerUrl && { href: providerUrl })}
          />
        )}
        <Link
          to={`/${encodeURIComponent(room.id)}`}
          onClick={close}
          className={classNames(
            'bg-primary text-on-primary hover:bg-primary-muted inline-flex h-7 shrink-0 items-center rounded-md px-3 text-xs font-semibold transition-colors',
            focusRing,
          )}
        >
          Join Room
        </Link>
      </footer>
    </aside>
  );
}
