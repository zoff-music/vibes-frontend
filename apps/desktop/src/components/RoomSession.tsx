import { trackBrowserPlayback } from '@vibes/api/browserAnalytics';
import { PlaybackActivityProvider, usePlaybackHeartbeat } from '@vibes/shared';
import { PushButton } from '@vibes/ui/web';
import { lazy, Suspense, useEffect } from 'preact/compat';
import { useRoomSession } from '../hooks/useRoomSession';
import { desktopBridge } from '../utils/desktopBridge';
import { navigate } from '../utils/navigation';
import { DesktopRoomSkeleton } from './room/DesktopRoomSkeleton';

const loadView = () => import('./room/DesktopRoomView');
const DesktopRoomView = lazy(async () => ({
  default: (await loadView()).DesktopRoomView,
}));

interface RoomSessionProps {
  roomId: string | null;
  floating: boolean;
}

// Keep the provider iframes mounted when the library covers the room.
export function RoomSession({ roomId, floating }: RoomSessionProps) {
  const { current, refresh, close, popOut, error } = useRoomSession(
    roomId,
    floating,
  );
  const heartbeat = usePlaybackHeartbeat(
    current?.room.id,
    trackBrowserPlayback,
  );
  useEffect(() => {
    if (roomId) void loadView();
  }, [roomId]);
  if (error)
    return (
      <div
        role="alert"
        className="text-theme flex flex-1 flex-col items-center justify-center gap-4"
      >
        <p>{error}</p>
        <PushButton onClick={refresh}>Try again</PushButton>
        {!floating && (
          <PushButton onClick={() => navigate('/library')}>Library</PushButton>
        )}
      </div>
    );
  const loading = roomId && (
    <DesktopRoomSkeleton id={roomId} floating={floating} />
  );
  if (!current) return loading;
  return (
    <Suspense fallback={loading}>
      <PlaybackActivityProvider value={heartbeat}>
        <DesktopRoomView
          key={current.room.id}
          session={current}
          refresh={refresh}
          minimized={!roomId}
          floating={floating}
          onClose={close}
          {...(!floating && desktopBridge() && { onPopOut: popOut })}
        />
      </PlaybackActivityProvider>
    </Suspense>
  );
}
