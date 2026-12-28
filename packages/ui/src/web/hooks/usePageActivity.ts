import { useFetcher } from '@kasperrt/smolter/preact';
import type { ActivityIntent, PlausibleSurface } from '@vibes/models';
import { usePlaybackHeartbeat } from '@vibes/shared';
import { useCallback, useEffect } from 'preact/compat';

interface PageActivityOptions {
  action?: string;
  surface: Extract<PlausibleSurface, 'cast' | 'embed' | 'remote' | 'tv'>;
  roomId?: string | null;
}

// Use a separate fetcher so reporting never replaces a pending playback or
// pairing action. Submit only the room ID, never the current URL or tokens.
export function usePageActivity({
  action,
  surface,
  roomId,
}: PageActivityOptions) {
  const { submit } = useFetcher();
  const report = useCallback(
    (intent: ActivityIntent) => {
      void submit(
        { intent, surface, roomId: roomId ?? '' },
        { method: 'post', ...(action && { action }) },
      );
    },
    [action, roomId, submit, surface],
  );

  useEffect(() => {
    report('trackPageview');
  }, [report]);

  return usePlaybackHeartbeat(roomId, () => report('trackPlayback'));
}
