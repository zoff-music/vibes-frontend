import {
  useLoaderData,
  useRouteLoaderData,
  useRouter,
} from '@kasperrt/smolter/preact';
import {
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'preact/compat';
import type { RootLoaderData } from '../../root/loader';
import type { RoomLoaderData } from '../../routes/$id.$/loader';
import { useDesktopUiStore } from '../../stores/desktopUiStore';
import { usePersistentPlayerStore } from '../../stores/persistentPlayerStore';
import { desktopBridge } from '../../utils/desktopBridge';

const RoomView = lazy(async () => {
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
  const data = useLoaderData<RoomLoaderData>();
  const active =
    snapshot.path === '/:id/*' && !snapshot.error && Boolean(data?.room);
  const enabled = usePersistentPlayerStore((state) => state.enabled);
  const rootData = useRouteLoaderData<RootLoaderData>('root');
  const isDesktop = Boolean(rootData?.desktop);
  const isFloatingWindow = Boolean(rootData?.floating);
  // Desktop: the room always keeps playing while you browse the app. With the
  // persistent player on, leaving the room pops the player out into the
  // floating window instead of the in-app mini player.
  const floatOut = isDesktop && !isFloatingWindow && enabled;
  const retain = isDesktop ? !isFloatingWindow && !floatOut : enabled;
  const [retained, setRetained] = useState<RoomLoaderData | null>(null);
  const current = active ? data : retain ? retained : null;
  const leftRoom = useRef<{ id: string; name: string } | null>(null);
  const setActiveRoomId = usePersistentPlayerStore(
    (state) => state.setActiveRoomId,
  );

  useEffect(() => {
    setActiveRoomId(current?.room.id ?? null);
    return () => setActiveRoomId(null);
  }, [current?.room.id, setActiveRoomId]);

  useEffect(() => {
    if (active) setRetained(data);
    else if (!retain) setRetained(null);
  }, [active, data, retain]);

  const roomId = data?.room?.id;
  const roomName = data?.room?.name;
  useEffect(() => {
    if (active && roomId) {
      leftRoom.current = { id: roomId, name: roomName ?? roomId };
      return;
    }
    const room = leftRoom.current;
    leftRoom.current = null;
    const bridge = desktopBridge();
    if (!room || !floatOut || !bridge) return;
    useDesktopUiStore.getState().setFloatingRoom(room);
    void bridge.floating('open', room.id);
  }, [active, roomId, roomName, floatOut]);

  return (
    <Suspense fallback={null}>
      {current && (
        <RoomView
          loaderData={current}
          minimized={!active}
          persistent={isDesktop || enabled}
          floating={isFloatingWindow}
          onClose={() => {
            setRetained(null);
          }}
        />
      )}
    </Suspense>
  );
}
