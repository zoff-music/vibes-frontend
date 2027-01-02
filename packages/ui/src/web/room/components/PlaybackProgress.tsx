import { usePlaybackStore } from '@vibes/shared';
import React, { useEffect, useState } from 'preact/compat';
import { PlaybackProgress as SharedPlaybackProgress } from '../../components/PlaybackProgress';

interface PlaybackProgressProps {
  durationMs: number;
  isSSR: boolean;
}

export const PlaybackProgress: React.FC<PlaybackProgressProps> = React.memo(
  ({ durationMs, isSSR }) => {
    const authoritativePlayback = usePlaybackStore(
      (state) => state.authoritativePlayback,
    );
    const getAuthoritativePositionMs = usePlaybackStore(
      (state) => state.getAuthoritativePositionMs,
    );
    const [positionMs, setPositionMs] = useState(
      authoritativePlayback.positionMs,
    );

    useEffect(() => {
      const updatePosition = () => {
        setPositionMs(getAuthoritativePositionMs());
      };
      updatePosition();

      if (!authoritativePlayback.isPlaying) return;

      let interval: ReturnType<typeof setInterval> | null = null;
      const start = () => {
        if (interval || document.hidden) return;
        interval = setInterval(updatePosition, PLAYBACK_POSITION_INTERVAL_MS);
      };
      const stop = () => {
        if (!interval) return;
        clearInterval(interval);
        interval = null;
      };
      const onVisibilityChange = () => {
        if (document.hidden) {
          stop();
          return;
        }
        updatePosition();
        start();
      };

      start();
      document.addEventListener('visibilitychange', onVisibilityChange);

      return () => {
        stop();
        document.removeEventListener('visibilitychange', onVisibilityChange);
      };
    }, [authoritativePlayback, getAuthoritativePositionMs]);

    return (
      <div className="mt-3 pr-6 pl-4 @md:pr-7 @md:pl-5">
        <SharedPlaybackProgress
          durationMs={durationMs}
          positionMs={isSSR ? 0 : positionMs}
        />
      </div>
    );
  },
);

const PLAYBACK_POSITION_INTERVAL_MS = 500;
