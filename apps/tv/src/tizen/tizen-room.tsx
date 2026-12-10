import type { PlaybackStateV2, PlaylistItem, RoomV2 } from '@vibes/models';
import { classNames } from '@vibes/shared';
import {
  formatPlaybackSeconds,
  getQueueRemainderLabel,
  getRoomLabels,
} from '@vibes/ui/shared';
import {
  ExplicitBadge,
  ProviderAttributionMark,
  VoteIcon,
} from '@vibes/ui/web';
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
      const height = queue.getBoundingClientRect().height;
      setVisibleQueueLength(
        Math.max(
          0,
          Math.floor(
            (height + queueTrackGap) / (queueTrackHeight + queueTrackGap),
          ),
        ),
      );
    };
    updateVisibleQueueLength();
    const observer = new ResizeObserver(updateVisibleQueueLength);
    observer.observe(queue);

    return () => observer.disconnect();
  }, []);
  const displayedListenerCount = listenerCount || room.userCount || 0;
  const queueRemainderLabel = getQueueRemainderLabel(
    queued.length,
    visibleQueueLength,
  );

  return (
    <div className="relative flex h-full overflow-hidden p-6">
      <section className="border-tv-border bg-tv-card flex h-full w-[69%] shrink-0 flex-col overflow-hidden rounded-[2rem] border">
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
          <TizenPlaybackStatus
            durationSeconds={current?.duration ?? 0}
            playback={playback}
          />
        </div>
      </section>

      <div className="h-full min-w-0 flex-1 pl-6">
        <aside className="border-tv-border bg-tv-card flex h-full flex-col rounded-[2rem] border p-6">
          <header className="tv-space-y-3 border-tv-border mb-4 flex shrink-0 flex-col border-b pb-4">
            <div className="flex items-start justify-between">
              <div className="min-w-0 pr-3">
                <div className="tv-space-x-2 mb-1 flex items-center">
                  <span
                    className={classNames(
                      'rounded-full px-2.5 py-0.5 text-xs',
                      room.roomType === 'WATCH'
                        ? 'bg-accent/20 text-accent'
                        : 'bg-primary/20 text-primary',
                    )}
                  >
                    {room.roomType === 'WATCH' ? 'Watch' : 'Music'}
                  </span>
                  {room.flagged && <ExplicitBadge />}
                </div>
                <p className="truncate text-2xl font-bold">{room.name}</p>
              </div>
              <div className="tv-space-x-2 border-accent/30 bg-tv-surface text-tv-text flex shrink-0 items-center rounded-full border px-3.5 py-1.5 text-sm whitespace-nowrap">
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
            <h2 className="text-tv-muted text-xs tracking-[0.2em] whitespace-nowrap uppercase">
              Up Next ({queued.length})
            </h2>
          </header>

          <div className="min-h-0 flex-1 overflow-hidden" ref={queueRef}>
            {queued.length === 0 && (
              <div className="border-tv-border text-tv-muted flex h-full items-center justify-center rounded-2xl border text-center">
                The queue is empty
              </div>
            )}
            {queued.length > 0 && (
              <div className="flex h-full flex-col">
                <div className="tv-space-y-3 flex shrink-0 flex-col">
                  {queued
                    .slice(0, visibleQueueLength)
                    .map((playlistItem, index) => (
                      <div
                        className="tv-space-x-3 border-tv-border bg-tv-surface flex h-20 items-center rounded-2xl border px-3.5"
                        key={playlistItem.id}
                      >
                        <span className="text-tv-muted w-6 shrink-0 text-center text-xs">
                          {index + 1}
                        </span>
                        <img
                          alt=""
                          className="border-tv-border size-14 shrink-0 rounded-lg border object-cover"
                          decoding="async"
                          loading="lazy"
                          src={playlistItem.thumbnailUrl}
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-bold">
                            {playlistItem.title}
                          </p>
                          <div className="tv-space-x-1 text-tv-muted mt-0.5 flex min-w-0 items-center text-xs">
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
                        <span className="tv-space-x-1 bg-accent/15 text-accent flex shrink-0 items-center rounded-full px-2.5 py-1 text-xs">
                          <VoteIcon className="size-3.5" />
                          <span>{playlistItem.voteCount ?? 0}</span>
                        </span>
                      </div>
                    ))}
                </div>
                {queueRemainderLabel && (
                  <div className="text-tv-muted flex min-h-7 flex-1 items-center justify-center text-xs">
                    {queueRemainderLabel}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="border-tv-border bg-tv-surface mt-4 grid grid-cols-[minmax(0,1fr)_auto] items-center rounded-2xl border p-3.5">
            <div className="min-w-0 pr-4">
              <p className="text-accent text-xs tracking-[0.2em] uppercase">
                Scan to join
              </p>
              <p className="mt-1 truncate text-base font-bold">
                zoff.me/{roomId}
              </p>
              <p className="text-tv-muted mt-0.5 text-xs">
                Add {labels.items} &amp; vote from your phone
              </p>
            </div>
            <QrCode value={joinUrl} />
          </div>
        </aside>
      </div>
    </div>
  );
}

const queueTrackHeight = 80;
const queueTrackGap = 12;
