import type { PlaybackStateV2, PlaylistItem, RoomV2 } from '@vibes/models';
import { classNames } from '@vibes/shared';
import {
  formatPlaybackSeconds,
  getQueueRemainderLabel,
  getRoomLabels,
  getScreenQueueCount,
} from '@vibes/ui/shared';
import { ExplicitBadge } from '@vibes/ui/web/components/ExplicitBadge';
import { ProviderAttributionMark } from '@vibes/ui/web/components/ProviderAttributionMark';
import { VoteIcon } from '@vibes/ui/web/icons';
import { useEffect, useRef, useState } from 'preact/compat';
import { QrCode } from '@/tizen/qr-code';
import { TizenPlaybackStatus } from '@/tizen/tizen-playback-status';
import { TizenProviderSurface } from '@/tizen/tizen-provider-surface';
import { TizenRoomControls } from '@/tizen/tizen-room-controls';

interface TizenRoomProps {
  listenerCount: number;
  onLeave: () => void;
  playback: PlaybackStateV2;
  room: RoomV2;
  roomId: string;
  playlistItems: PlaylistItem[];
}

export function TizenRoom({
  listenerCount,
  onLeave,
  playback,
  room,
  roomId,
  playlistItems,
}: TizenRoomProps) {
  const labels = getRoomLabels(room.roomType);
  const queueRef = useRef<HTMLDivElement>(null);
  const [visibleQueueLength, setVisibleQueueLength] = useState(0);
  const isGenerating = Boolean(room.isGenerating);
  const current = playback.currentPlaylistItem;
  const queued = current
    ? playlistItems.filter((playlistItem) => playlistItem.id !== current.id)
    : playlistItems;
  const joinUrl = `https://zoff.me/${encodeURIComponent(roomId)}`;
  useEffect(() => {
    const queue = queueRef.current;

    if (!queue) return;

    const updateVisibleQueueLength = () => {
      const rowHeight =
        Number.parseFloat(
          window.getComputedStyle(queue).getPropertyValue('--queue-row-height'),
        ) || 80;
      setVisibleQueueLength(
        getScreenQueueCount(
          queue.getBoundingClientRect().height,
          rowHeight,
          queued.length,
        ),
      );
    };
    updateVisibleQueueLength();
    const observer = new ResizeObserver(updateVisibleQueueLength);
    observer.observe(queue);

    return () => observer.disconnect();
  }, [queued.length]);
  const displayedListenerCount = listenerCount || room.userCount || 0;
  const queueRemainderLabel = getQueueRemainderLabel(
    queued.length,
    visibleQueueLength,
  );

  return (
    <div className="relative flex h-full overflow-hidden p-6">
      <section className="border-tv-border bg-tv-card flex h-full w-[65%] shrink-0 flex-col overflow-hidden rounded-3xl border">
        <div className="relative min-h-0 flex-1 bg-black">
          <TizenProviderSurface
            isGenerating={isGenerating}
            musicRoom={room.roomType === 'MUSIC'}
            preloadSoundCloudItem={
              room.settings.enabledSources.includes('soundcloud')
                ? (playlistItems.find(
                    (item) => item.sourceType === 'soundcloud',
                  ) ?? null)
                : null
            }
            playback={playback}
          />
        </div>
        <div className="border-tv-border shrink-0 border-t bg-black py-4 pr-5 pl-7">
          <div className="tv-space-x-5 flex items-center">
            {current?.thumbnailUrl && (
              <img
                alt=""
                className="border-tv-border size-16 shrink-0 rounded-lg border object-cover"
                src={current.thumbnailUrl}
              />
            )}
            <div className="min-w-0 flex-1">
              <h1 className="mb-1 truncate text-2xl font-bold">
                {current?.title ?? 'Nothing playing'}
              </h1>
              <p className="text-tv-muted truncate text-base">
                {current?.publisher ?? 'Waiting for the room queue'}
              </p>
            </div>
            {current && (
              <ProviderAttributionMark
                appearance="dark"
                provider={current.sourceType}
                size="lg"
                title={current.title}
              />
            )}
          </div>
          <TizenPlaybackStatus durationSeconds={current?.duration ?? 0} />
        </div>
      </section>

      <div className="h-full min-w-0 flex-1 pl-6">
        <aside className="border-tv-border bg-tv-card flex h-full flex-col rounded-3xl border p-6">
          <header className="tv-space-y-3 border-tv-border flex shrink-0 flex-col border-b pb-3">
            <div className="flex items-start justify-between">
              <div className="min-w-0 pr-3">
                <div className="tv-space-x-2 mb-1 flex items-center">
                  <span
                    className={classNames(
                      'text-base',
                      room.roomType === 'WATCH'
                        ? 'text-accent'
                        : 'text-pink-300',
                    )}
                  >
                    {room.roomType === 'WATCH' ? 'Watch' : 'Music'}
                  </span>
                  {room.flagged && <ExplicitBadge />}
                </div>
                <p className="truncate text-2xl font-bold">{room.name}</p>
              </div>
              <div className="tv-space-x-2 text-tv-muted flex shrink-0 items-center py-1.5 text-lg whitespace-nowrap">
                <span className="bg-accent size-2 shrink-0 rounded-full" />
                <span>
                  {displayedListenerCount}{' '}
                  {displayedListenerCount === 1
                    ? labels.participant
                    : labels.participants}
                </span>
              </div>
            </div>
            <TizenRoomControls
              key={current?.id ?? 'empty'}
              hasCurrentItem={Boolean(current)}
              room={room}
              roomId={roomId}
              onLeave={onLeave}
            />
            <h2 className="text-tv-muted text-lg whitespace-nowrap">
              Up next · {queued.length}
            </h2>
          </header>

          <div
            className="min-h-0 flex-1 overflow-hidden [--queue-row-height:80px] 2xl:[--queue-row-height:112px]"
            ref={queueRef}
          >
            {queued.length === 0 && (
              <div className="text-tv-muted flex h-full items-center justify-center text-center text-xl">
                The queue is empty
              </div>
            )}
            {queued.length > 0 && (
              <div className="flex h-full flex-col">
                <div className="flex shrink-0 flex-col">
                  {queued
                    .slice(0, visibleQueueLength)
                    .map((playlistItem, index) => (
                      <div
                        className="tv-space-x-3 border-tv-border flex h-(--queue-row-height) items-center border-b last:border-0"
                        key={playlistItem.id}
                      >
                        <span className="text-tv-muted w-4 shrink-0 text-center text-base">
                          {index + 1}
                        </span>
                        <img
                          alt=""
                          className="border-tv-border size-14 shrink-0 rounded-lg border object-cover 2xl:size-18"
                          decoding="async"
                          loading="lazy"
                          src={playlistItem.thumbnailUrl}
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-base font-bold 2xl:text-xl">
                            {playlistItem.title}
                          </p>
                          <div className="tv-space-x-1 text-tv-muted mt-1 flex min-w-0 items-center text-sm 2xl:text-base">
                            <span className="min-w-0 truncate">
                              {playlistItem.publisher ?? 'Unknown Artist'}
                            </span>
                            <span aria-hidden="true" className="shrink-0">
                              ·
                            </span>
                            <span className="shrink-0">
                              {formatPlaybackSeconds(playlistItem.duration)}
                            </span>
                            <span aria-hidden="true" className="shrink-0">
                              ·
                            </span>
                            <ProviderAttributionMark
                              appearance="dark"
                              className="text-tv-muted px-0 py-0"
                              provider={playlistItem.sourceType}
                              title={playlistItem.title}
                              variant="text"
                            />
                          </div>
                        </div>
                        <span className="tv-space-x-1 text-accent flex shrink-0 items-center text-base 2xl:text-lg">
                          <VoteIcon className="size-4 2xl:size-5" />
                          <span>{playlistItem.voteCount ?? 0}</span>
                        </span>
                      </div>
                    ))}
                </div>
                {queueRemainderLabel && (
                  <div className="text-tv-muted flex min-h-7 flex-1 items-center justify-center text-base">
                    {queueRemainderLabel}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="border-tv-border grid shrink-0 grid-cols-[auto_minmax(0,1fr)] items-center border-t pt-4">
            <QrCode value={joinUrl} />
            <div className="min-w-0 pl-4">
              <p className="text-accent text-lg 2xl:text-xl">Scan to join</p>
              <p className="mt-1 truncate text-lg font-bold 2xl:text-2xl">
                zoff.me/{roomId}
              </p>
              <p className="text-tv-muted mt-1 text-base">
                Add {labels.items} and vote from your phone
              </p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
