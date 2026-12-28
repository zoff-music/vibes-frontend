import { getRoomAnalyticsPath } from '@vibes/api';
import { usePlaybackHeartbeat } from '@vibes/shared';
import { usePathname } from 'expo-router';
import { useEffect } from 'react';
import { useRoomSession } from '@/providers/app-provider';
import { reportActivity } from '@/requests/report-activity';

export function useMobileActivity() {
  const pathname = usePathname();
  const { controllerRemote, roomId } = useRoomSession();
  const activeRoom = roomId || controllerRemote?.roomId;
  const path = activeRoom ? getRoomAnalyticsPath(activeRoom) : pathname;

  useEffect(() => {
    void reportActivity('trackPageview', path);
  }, [path]);

  return usePlaybackHeartbeat(roomId, () =>
    reportActivity('trackPlayback', path),
  );
}
