import { useFetcher } from '@kasperrt/smolter/preact';
import { usePageVisibility } from '@vibes/shared';
import { useEffect, useRef, useState } from 'preact/compat';
import {
  type PlaybacksData,
  type RoomPlayback,
  roomPlaybacksUrl,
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
  const [playbacks, setPlaybacks] = useState<Record<string, RoomPlayback>>({});
  const load = useRef(fetcher.load);
  load.current = fetcher.load;
  const key = ids.join(',');

  useEffect(() => {
    if (!key || !visible) return;
    const roomIds = key.split(',');
    void load.current(roomPlaybacksUrl(roomIds));
    const timer = window.setInterval(
      () => void load.current(roomPlaybacksUrl(roomIds, true)),
      refreshMs,
    );

    return () => window.clearInterval(timer);
  }, [key, visible]);

  useEffect(() => {
    if (!fetcher.data) return;
    const incoming = fetcher.data.playbacks;
    setPlaybacks((previous) => {
      let changed = false;
      const merged: Record<string, RoomPlayback> = { ...previous };
      for (const [id, entry] of Object.entries(incoming)) {
        const prev = previous[id];
        const same =
          prev &&
          prev.playback.currentPlaylistItem?.id ===
            entry.playback.currentPlaylistItem?.id &&
          prev.playback.isPlaying === entry.playback.isPlaying;
        if (!same) {
          merged[id] = entry;
          changed = true;
        }
      }
      return changed ? merged : previous;
    });
  }, [fetcher.data]);

  return playbacks;
}
