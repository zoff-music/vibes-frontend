import { resolvePlaylistItemThumbnail } from '@vibes/shared';
import { getRoomLabels } from '@vibes/ui/shared';
import { ProviderAttributionMark } from '@vibes/ui/web';
import React from 'preact/compat';
import { QRCodeSVG } from 'qrcode.react';
import { useCast } from './CastProvider';
import { CastQueue } from './CastQueue';
import { CastTrackProgress } from './CastTrackProgress';
import { PlayerLayer } from './PlayerLayer';

export const ActiveView: React.FC = () => {
  const { currentPlaylistItem, queue, roomInfo, roomId } = useCast();
  const labels = getRoomLabels(roomInfo?.roomType ?? 'MUSIC');

  if (!currentPlaylistItem) return null;

  const joinUrl = `${window.location.origin}/${encodeURIComponent(roomId ?? '')}`;
  const upNext = queue.filter(
    (playlistItem) => playlistItem.id !== currentPlaylistItem.id,
  );
  const participantCount = roomInfo?.participantCount ?? 0;
  const roomName = roomInfo?.name ?? roomId;

  const isWatch = roomInfo?.roomType === 'WATCH';
  const joinHost = `${window.location.host}/${encodeURIComponent(roomId ?? '')}`;

  return (
    <div className="cast-square:flex-col cast-compact:gap-3 cast-compact:p-3 font-body flex h-screen w-screen flex-row gap-5 overflow-hidden p-5 max-sm:gap-2 max-sm:p-2">
      <div className="cast-square:h-auto cast-square:min-h-0 cast-landscape:w-[64%] cast-square:w-full cast-square:shrink cast-short-square:grow-3 cast-square-wide:grow-11 cast-square:basis-0 border-cast-border-strong dark:border-cast-border-strong-dark dark:bg-cast-panel-dark flex h-full w-[65%] shrink-0 flex-col overflow-hidden rounded-2xl border bg-white [contain:layout_paint] max-sm:grow-6">
        <div className="relative min-h-0 flex-1 bg-black">
          <PlayerLayer />
        </div>

        <div className="border-cast-border cast-compact:p-3 cast-compact:px-5 cast-short:py-2 dark:border-cast-border-dark dark:bg-cast-track-dark shrink-0 border-t bg-white px-7 py-5 max-sm:px-3.5 max-sm:py-2.5">
          <div className="cast-compact:gap-3 flex items-center gap-5 max-sm:gap-3">
            <div className="cast-short:hidden relative shrink-0">
              <img
                src={resolvePlaylistItemThumbnail(
                  currentPlaylistItem.thumbnailUrl,
                )}
                alt={currentPlaylistItem.title}
                decoding="async"
                className="cast-compact:h-14 cast-compact:w-14 border-cast-border dark:border-cast-border-dark h-18 w-18 rounded-xl border object-cover max-sm:h-12 max-sm:w-12"
              />
            </div>
            <div className="min-w-0 flex-1">
              <h1 className="cast-compact:mb-0.5 cast-compact:text-lg text-text dark:text-dark-text mb-1 truncate font-sans text-2xl leading-tight font-semibold tracking-normal normal-case max-sm:mb-0.5 max-sm:text-base">
                {currentPlaylistItem.title}
              </h1>
              <p className="cast-compact:text-sm text-text-muted dark:text-dark-text-muted font-body truncate text-base max-sm:text-xs">
                {currentPlaylistItem.publisher || 'Unknown publisher'}
              </p>
            </div>

            <ProviderAttributionMark
              provider={currentPlaylistItem.sourceType}
              size="lg"
              title={currentPlaylistItem.title}
            />
          </div>

          <CastTrackProgress playlistItem={currentPlaylistItem} />
        </div>
      </div>

      <div className="cast-square:h-auto cast-square:min-h-0 cast-square:w-full cast-square:shrink cast-short-square:grow-2 cast-square-wide:grow-9 cast-square:basis-0 border-cast-border-strong cast-compact:p-3 dark:border-cast-border-strong-dark dark:bg-cast-panel-dark flex h-full min-w-0 flex-1 flex-col rounded-2xl border bg-white p-6 [contain:layout_paint] max-sm:grow-5 max-sm:p-2.5">
        <div className="cast-compact:mb-3 border-cast-border cast-compact:pb-3 dark:border-cast-border-dark mb-4 flex items-center justify-between gap-3 border-b pb-4 max-sm:mb-2 max-sm:pb-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span
                className={
                  isWatch
                    ? 'bg-secondary/15 dark:text-secondary shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium text-cyan-800'
                    : 'bg-primary/15 dark:text-primary-light shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium text-pink-800'
                }
              >
                {isWatch ? 'Watch' : 'Music'}
              </span>
              <p className="text-text dark:text-dark-text truncate text-base font-semibold max-sm:text-sm">
                {roomName}
              </p>
            </div>
            <h2 className="text-text-muted dark:text-dark-text-muted mt-1 font-sans text-xs font-medium tracking-normal normal-case">
              Up next ({upNext.length})
            </h2>
          </div>
          <div className="cast-compact:shrink-0 border-cast-border bg-surface cast-compact:px-2.5 cast-compact:py-1 cast-compact:text-xs text-text-muted dark:border-cast-border-dark dark:bg-cast-surface-dark dark:text-dark-text-muted flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm tabular-nums max-sm:px-2 max-sm:py-1 max-sm:text-xs">
            <span
              className={
                isWatch
                  ? 'bg-secondary h-2 w-2 rounded-full'
                  : 'bg-primary h-2 w-2 rounded-full'
              }
            />
            {participantCount}{' '}
            {participantCount === 1 ? labels.participant : labels.participants}
          </div>
        </div>

        <CastQueue playlistItems={upNext} />

        <div className="cast-compact:mt-3 cast-tiny-square:hidden cast-compact:gap-3 border-cast-border bg-surface cast-compact:p-3 dark:border-cast-border-dark dark:bg-cast-surface-dark mt-4 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4 rounded-2xl border p-3.5 max-sm:mt-2 max-sm:gap-2 max-sm:p-2">
          <div className="inline-flex shrink-0 items-center justify-center rounded-xl bg-white p-2">
            <QRCodeSVG
              className="cast-compact:h-16 cast-short:h-14 cast-compact:w-16 cast-short:w-14 h-22 w-22 max-sm:h-14 max-sm:w-14"
              value={joinUrl}
              size={88}
              bgColor="#ffffff"
              fgColor="#000000"
              level="H"
              marginSize={4}
              title={`Join ${roomName}`}
              imageSettings={{
                src: castLogoUrl,
                height: 18,
                width: 18,
                excavate: true,
              }}
            />
          </div>
          <div className="min-w-0">
            <p
              className={
                isWatch
                  ? 'dark:text-secondary text-xs font-semibold tracking-wider text-cyan-700 uppercase'
                  : 'dark:text-primary-light text-xs font-semibold tracking-wider text-pink-700 uppercase'
              }
            >
              Scan to join
            </p>
            <p className="text-text dark:text-dark-text mt-1 truncate text-base font-semibold">
              {joinHost}
            </p>
            <p className="cast-short:hidden text-text-subtle dark:text-dark-text-subtle mt-1 text-xs max-sm:hidden">
              Add {labels.items} and vote from your phone
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

const castLogoUrl = `${import.meta.env.BASE_URL}logo.png`;
