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
        <div className="mb-3 flex flex-wrap items-center gap-2">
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
            density === 'compact' ? 'gap-3 p-3' : 'gap-3 p-3 sm:gap-4 sm:p-4',
          )}
        >
          <div className="relative z-10 shrink-0">
            <PlaylistItemArtwork
              thumbnailUrl={playlistItem.thumbnailUrl}
              width={64}
              height={64}
              fetchPriority={priority ? 'high' : 'auto'}
              className={classNames(
                'rounded-md border border-theme object-cover shadow-xs',
                density === 'compact' ? 'h-12 w-12' : 'h-9 w-9 sm:h-16 sm:w-16',
              )}
            />
          </div>
          <div className="relative z-10 min-w-0 flex-1 overflow-hidden">
            <h2 className="font-body text-theme mb-1 line-clamp-2 max-w-full text-xs break-words normal-case">
              {playlistItem.title}
            </h2>
            <div className="text-theme-muted flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xs">
              <span className="line-clamp-2 min-w-0">
                {playlistItem.publisher || 'Unknown Artist'}
              </span>
              <span className="text-theme-muted shrink-0 font-mono text-xs">
                {formatPlaybackSeconds(playlistItem.duration)}
              </span>
            </div>
          </div>
          <ProviderAttributionMark
            provider={playlistItem.sourceType}
            title={playlistItem.title}
            {...(providerLink && providerUrl && { href: providerUrl })}
            className={classNames(
              'relative z-10',
              density === 'compact'
                ? '-mx-3 -my-3'
                : '-mx-3 -my-3 sm:-mx-4 sm:-my-4',
            )}
          />
        </div>
      </div>
    </>
  );
}
