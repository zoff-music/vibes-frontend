import {
  classNames,
  getProviderItemUrl,
  type PlaylistItem,
} from '@vibes/shared';
import { type ReactNode, useState } from 'preact/compat';
import { formatPlaybackSeconds, getProviderDisplayName } from '../../shared';
import { RemoteIcon } from '../icons';
import { PlaylistItemArtwork } from './PlaylistItemArtwork';
import { ProviderIcon } from './ProviderIcon';
import { Tooltip } from './Tooltip';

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
          <div className="vhs-scanlines pointer-events-none absolute inset-0 animate-none!" />
          <div className="relative z-10 shrink-0">
            <PlaylistItemArtwork
              thumbnailUrl={playlistItem.thumbnailUrl}
              width={64}
              height={64}
              fetchPriority={priority ? 'high' : 'auto'}
              className={classNames(
                'rounded-xl border border-theme object-cover shadow-xs transition-transform group-hover/card:scale-105',
                density === 'compact'
                  ? 'h-12 w-12'
                  : 'h-14 w-14 sm:h-16 sm:w-16',
              )}
            />
          </div>
          <div className="relative z-10 min-w-0 flex-1 overflow-hidden">
            <h2 className="font-display text-theme mb-1 block max-w-full truncate text-xs">
              {playlistItem.title}
            </h2>
            <div className="text-theme-muted flex min-w-0 items-center gap-2 overflow-hidden text-xs">
              <span className="min-w-0 truncate">
                {playlistItem.publisher || 'Unknown Artist'}
              </span>
              <span className="text-theme-subtle">•</span>
              <span className="text-theme-muted shrink-0 font-mono text-xs">
                {formatPlaybackSeconds(playlistItem.duration)}
              </span>
            </div>
          </div>
          <div className="relative z-10 flex shrink-0 items-center justify-center">
            {providerUrl && providerLink && (
              <Tooltip
                align="end"
                className="inline-flex"
                content={`Open on ${getProviderDisplayName(playlistItem.sourceType)}`}
              >
                <a
                  href={providerUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-theme hover:bg-theme focus:ring-secondary/40 inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-lg px-1 transition-colors focus:ring-2 focus:outline-hidden"
                  aria-label={`Open ${playlistItem.title} on ${getProviderDisplayName(playlistItem.sourceType)}`}
                >
                  <ProviderIcon
                    className="h-6 w-9"
                    provider={playlistItem.sourceType}
                  />
                </a>
              </Tooltip>
            )}
            {(!providerLink ||
              (!providerUrl && playlistItem.sourceType === 'soundcloud')) && (
              <ProviderIcon
                className="text-theme h-6 w-9"
                provider={playlistItem.sourceType}
                role="img"
                aria-hidden="false"
                aria-label={getProviderDisplayName(playlistItem.sourceType)}
              />
            )}
          </div>
        </div>
      </div>
    </>
  );
}
