import { useLoaderData, useRouter } from '@kasperrt/smolter/preact';
import { trackBrowserPlayback } from '@vibes/api/browserAnalytics';
import type { RoomSessionData } from '@vibes/models';
import { PlaybackActivityProvider, usePlaybackHeartbeat } from '@vibes/shared';
import { usePersistentPlayerStore } from '@vibes/shared/room-library';
import {
  lazy,
  Suspense,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from 'preact/compat';
import { getLoadedWebRoomView } from '../../utils/warmRoomEntry';

const WebRoomView = lazy(async () => {
  const module = await import('../../routes/$id.$/components/RoomView');
  return { default: module.RoomView };
});

// This owner stays at one position above the outlet. Never portal/reparent
// provider iframes: moving their DOM nodes can reset playback too.
export function RoomSession() {
  const router = useRouter();

  const snapshot = useSyncExternalStore(
    router.subscribe,
    router.getSnapshot,
    router.getSnapshot,
  );
  const data = useLoaderData<RoomSessionData>();
  const active =
    snapshot.path === '/:id/*' && !snapshot.error && Boolean(data?.room);
  const enabled = usePersistentPlayerStore((state) => state.enabled);
  const [retained, setRetained] = useState<RoomSessionData | null>(null);
  const current = active ? data : enabled ? retained : null;
  const heartbeat = usePlaybackHeartbeat(
    current?.room.id,
    trackBrowserPlayback,
  );
  const hasRoom = Boolean(current);
  // Client navigation already loaded the view. Render it in the snapshot
  // instead of suspending for a second import. Keep the same component for
  // the session, including an initial SSR load and a docked player.
  const RoomView = useMemo(
    () => (hasRoom && getLoadedWebRoomView()) || WebRoomView,
    [hasRoom],
  );
  const setActiveRoomId = usePersistentPlayerStore(
    (state) => state.setActiveRoomId,
  );

  useEffect(() => {
    setActiveRoomId(current?.room.id ?? null);
    return () => setActiveRoomId(null);
  }, [current?.room.id, setActiveRoomId]);

  useEffect(() => {
    if (active) setRetained(data);
    else if (!enabled) setRetained(null);
  }, [active, data, enabled]);

  return (
    <Suspense fallback={null}>
      <PlaybackActivityProvider value={heartbeat}>
        {current && (
          <RoomView
            loaderData={current}
            minimized={!active}
            persistent={enabled}
            onClose={() => {
              setRetained(null);
            }}
          />
        )}
      </PlaybackActivityProvider>
    </Suspense>
  );
}
