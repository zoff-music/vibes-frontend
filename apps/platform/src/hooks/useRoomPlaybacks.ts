import { useFetcher } from '@kasperrt/smolter/preact';
import { usePageVisibility } from '@vibes/shared';
import { useEffect, useRef, useState } from 'preact/compat';
import {
  type PlaybacksData,
  type RoomPlayback,
  roomPlaybacksUrl,
  visibleRoomPlaybacks,
} from '../utils/roomPlayback';

const refreshMs = 60_000;

/**
 * What each listed room is playing, read without joining. Refreshes while the
 * window is visible so artwork follows the rooms. Preserves reference stability
 * when nothing visible changed so memoized rows skip re-rendering.
 */
export function useRoomPlaybacks(ids: readonly string[]) {
  const fetcher = useFetcher<PlaybacksData>();
  const visible = usePageVisibility();
  const [playbacks, setPlaybacks] = useState(
    () => new Map<string, RoomPlayback>(),
  );
  const load = useRef(fetcher.load);
  load.current = fetcher.load;
  const key = ids.join(',');

  useEffect(() => {
    if (!key || !visible) return;
    const roomIds = key.split(',');
    // Skip intermediate windows during a fling. Only the resting window
    // should start the per-room requests and periodically refresh them.
    let refresh: number | undefined;
    const settled = window.setTimeout(() => {
      void load.current(roomPlaybacksUrl(roomIds));
      refresh = window.setInterval(
        () => void load.current(roomPlaybacksUrl(roomIds, true)),
        refreshMs,
      );
    }, 120);

    return () => {
      window.clearTimeout(settled);
      window.clearInterval(refresh);
    };
  }, [key, visible]);

  useEffect(() => {
    const incoming = fetcher.data?.playbacks;
    const visibleIds = key ? key.split(',') : [];
    setPlaybacks((previous) =>
      visibleRoomPlaybacks(visibleIds, incoming, previous),
    );
  }, [fetcher.data, key]);

  return playbacks;
}
