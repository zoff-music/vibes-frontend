import { usePlaybackHeartbeat } from '@vibes/shared';
import { useEffect } from 'react';
import { reportActivity } from '@/requests/report-activity';

export function useTvActivity(roomId: string) {
  useEffect(() => {
    void reportActivity('trackPageview', roomId);
  }, [roomId]);

  return usePlaybackHeartbeat(roomId, (id) =>
    reportActivity('trackPlayback', id),
  );
}
