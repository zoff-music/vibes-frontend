import type { PlaylistItem } from '@vibes/models';
import { useEffect, useState } from 'react';
import { isAppVisible, subscribeToAppVisibility } from '@/lib/app-visibility';
import { loadRoomPlaybacks } from '@/requests/load-room-playbacks';

const refreshMs = 60_000;

export function useRoomPlaybacks(ids: readonly string[]) {
  const [playbacks, setPlaybacks] = useState(
    () => new Map<string, PlaylistItem | null>(),
  );

  useEffect(() => {
    if (!ids.length) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let controller: AbortController | undefined;

    const refresh = async () => {
      const request = new AbortController();
      controller = request;
      const items = await loadRoomPlaybacks(ids, request.signal);
      if (request.signal.aborted) return;
      setPlaybacks(items);
      timer = setTimeout(refresh, refreshMs);
    };
    const stop = () => {
      controller?.abort();
      clearTimeout(timer);
    };
    const unsubscribe = subscribeToAppVisibility((visible) => {
      stop();
      if (visible) void refresh();
    });
    if (isAppVisible()) void refresh();
    return () => {
      unsubscribe();
      stop();
    };
  }, [ids]);

  return playbacks;
}
