import { useEffect, useState } from 'react';
import {
  loadRoomPlaybacks,
  type TvRoomPlaybackEntry,
} from '@/requests/load-room-playbacks';

export function useRoomPlaybacks(
  ids: readonly string[],
): Record<string, TvRoomPlaybackEntry> {
  const [playbacks, setPlaybacks] = useState<
    Record<string, TvRoomPlaybackEntry>
  >({});
  const key = ids.join(',');

  useEffect(() => {
    if (!key) return;
    const roomIds = key.split(',').filter(Boolean);
    const controller = new AbortController();

    const applyIncoming = (incoming: Record<string, TvRoomPlaybackEntry>) => {
      if (controller.signal.aborted) return;
      setPlaybacks((previous) => {
        let changed = false;
        const merged: Record<string, TvRoomPlaybackEntry> = { ...previous };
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
    };

    void loadRoomPlaybacks(roomIds, controller.signal).then(applyIncoming);
    const timer = setInterval(() => {
      void loadRoomPlaybacks(roomIds, controller.signal, true).then(
        applyIncoming,
      );
    }, 60_000);

    return () => {
      controller.abort();
      clearInterval(timer);
    };
  }, [key]);

  return playbacks;
}
