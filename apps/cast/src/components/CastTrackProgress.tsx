import { type PlaylistItem, usePlaybackStore } from '@vibes/shared';
import {
  formatPlaybackMilliseconds,
  getPlaybackPresentation,
} from '@vibes/ui/shared';
import { useEffect, useState } from 'preact/compat';

interface Props {
  playlistItem: PlaylistItem;
}

export function CastTrackProgress({ playlistItem }: Props) {
  const authoritativePlayback = usePlaybackStore(
    (state) => state.authoritativePlayback,
  );
  const getAuthoritativePositionMs = usePlaybackStore(
    (state) => state.getAuthoritativePositionMs,
  );
  const [authoritativePositionMs, setAuthoritativePositionMs] = useState(
    authoritativePlayback.positionMs,
  );
  const durationMs = (playlistItem.duration || 0) * millisecondsPerSecond;
  const { boundedPositionMs } = getPlaybackPresentation(
    authoritativePositionMs,
    durationMs,
  );

  useEffect(() => {
    const updatePosition = () => {
      setAuthoritativePositionMs(getAuthoritativePositionMs());
    };
    updatePosition();

    if (!authoritativePlayback.isPlaying) return;

    const interval = setInterval(updatePosition, playbackPositionIntervalMs);

    return () => clearInterval(interval);
  }, [authoritativePlayback, getAuthoritativePositionMs]);

  const progressMax = durationMs || millisecondsPerSecond;

  return (
    <div className="cast-short:mt-2 mt-4 max-sm:mt-2.5">
      <div className="text-text-subtle dark:text-dark-text-subtle mb-2 flex justify-between font-mono text-xs tabular-nums">
        <span>{formatPlaybackMilliseconds(boundedPositionMs)}</span>
        <span>{formatPlaybackMilliseconds(durationMs)}</span>
      </div>
      <progress
        aria-label="Playback progress"
        className="[&::-moz-progress-bar]:from-primary [&::-moz-progress-bar]:to-secondary [&::-webkit-progress-value]:from-primary [&::-webkit-progress-value]:to-secondary block h-1.5 w-full appearance-none overflow-hidden rounded-full bg-black/10 dark:bg-white/15 [&::-moz-progress-bar]:rounded-full [&::-moz-progress-bar]:bg-linear-to-r [&::-webkit-progress-bar]:bg-transparent [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-linear-to-r"
        max={progressMax}
        value={boundedPositionMs}
      />
    </div>
  );
}

const millisecondsPerSecond = 1_000;

const playbackPositionIntervalMs = 250;
