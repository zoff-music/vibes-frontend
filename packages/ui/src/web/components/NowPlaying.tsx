import {
  classNames,
  getProviderItemUrl,
  type PlaylistItem,
} from '@vibes/shared';
import { type ReactNode, useState } from 'preact/compat';
import { formatPlaybackSeconds } from '../../shared';
import { RemoteIcon } from '../icons';
import { PlaylistItemArtwork } from './PlaylistItemArtwork';
import { ProviderAttributionMark } from './ProviderAttributionMark';

interface NowPlayingPlaylistItemProps {
  playlistItem: PlaylistItem;
  isPlaying: boolean;
  providerLink?: boolean;
  animate?: boolean;
  density?: 'normal' | 'compact';
  showStatus?: boolean;
  isHost?: boolean;
  priority?: boolean;
  statusAside?: ReactNode;
  statusClassName?: string;
}

export function NowPlayingPlaylistItem({
  playlistItem,
  isPlaying,
  providerLink = true,
  animate = true,
  density = 'normal',
  showStatus = true,
  isHost = false,
  priority = false,
  statusAside,
  statusClassName,
}: NowPlayingPlaylistItemProps) {
  const [entrance, setEntrance] = useState({
    id: playlistItem.id,
    changed: false,
  });

  if (entrance.id !== playlistItem.id) {
    setEntrance({ id: playlistItem.id, changed: true });
  }

  const providerUrl = getProviderItemUrl(
    playlistItem.sourceType,
    playlistItem.sourceId,
    playlistItem.providerUrl,
  );

  return (
    <>
      {showStatus && (
        <div
          className={classNames(
            'mb-3 flex flex-wrap items-center gap-2',
            statusClassName,
          )}
        >
          <div
            className={classNames(
              'h-2 w-2 rounded-full',
              isPlaying
                ? 'bg-secondary shadow-secondary-strong'
                : 'bg-white/30',
              isPlaying && animate && 'motion-safe:animate-pulse',
            )}
          />
          <span className="font-display text-2xs text-theme-muted tracking-label">
            {isPlaying ? 'Now Playing' : 'Paused'}
          </span>
          {isHost && (
            <span className="text-secondary ml-auto inline-flex items-center gap-1 text-xs">
              <RemoteIcon aria-hidden="true" className="h-4 w-4" />
              You are hosting
            </span>
          )}
          {statusAside && <div className="ml-auto">{statusAside}</div>}
        </div>
      )}
      <div
        key={playlistItem.id}
        className={classNames(
          'overflow-hidden',
          animate && entrance.changed && 'motion-safe:animate-slide-up',
        )}
      >
        <div
          className={classNames(
            'group/card panel-surface no-box backdrop-filter-none! relative flex min-w-0 items-center overflow-hidden rounded-2xl',
            density === 'compact'
              ? 'gap-3 py-2 pr-1.5 pl-3'
              : 'gap-3 py-2 pr-1.5 pl-3 sm:gap-4 sm:py-3 sm:pr-2 sm:pl-4',
          )}
        >
          <div className="relative z-10 shrink-0">
            <PlaylistItemArtwork
              thumbnailUrl={playlistItem.thumbnailUrl}
              width={64}
              height={64}
              fetchPriority={priority ? 'high' : 'auto'}
              className={classNames(
                'rounded-lg border border-theme object-cover shadow-xs',
                density === 'compact'
                  ? 'h-12 w-12'
                  : 'h-12 w-12 sm:h-14 sm:w-14',
              )}
            />
          </div>
          <div className="relative z-10 min-w-0 flex-1 overflow-hidden">
            <h2 className="font-body text-theme mb-0.5 line-clamp-2 max-w-full text-xs leading-snug break-words normal-case sm:text-sm">
              {playlistItem.title}
            </h2>
            <div className="text-theme-muted flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs">
              <span className="line-clamp-1 min-w-0">
                {playlistItem.publisher || 'Unknown Artist'}
              </span>
              <span aria-hidden="true" className="text-theme-subtle">
                ·
              </span>
              <span className="text-theme-muted shrink-0 font-mono text-xs tabular-nums">
                {formatPlaybackSeconds(playlistItem.duration)}
              </span>
            </div>
          </div>
          <ProviderAttributionMark
            provider={playlistItem.sourceType}
            title={playlistItem.title}
            {...(providerLink && providerUrl && { href: providerUrl })}
            className="relative z-10"
          />
        </div>
      </div>
    </>
  );
}
