import {
  useLoaderData,
  useNavigate,
  useRouter,
} from '@kasperrt/smolter/preact';
import { trackBrowserPlayback } from '@vibes/api/browserAnalytics';
import {
  PlaybackActivityProvider,
  safeWrapAsync,
  showToast,
  usePlaybackHeartbeat,
} from '@vibes/shared';
import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'preact/compat';
import { useAppRootData } from '../../root/clientRootData';
import type { RoomLoaderData } from '../../routes/$id.$/loader';
import { useDesktopUiStore } from '../../stores/desktopUiStore';
import { usePersistentPlayerStore } from '../../stores/persistentPlayerStore';
import { useRoomPreviewStore } from '../../stores/roomPreviewStore';
import { desktopBridge } from '../../utils/desktopBridge';
import { getLoadedWebRoomView } from '../../utils/warmRoomEntry';

const WebRoomView = lazy(async () => {
  const module = await import('../../routes/$id.$/components/RoomView');
  return { default: module.RoomView };
});

const DesktopRoomView = lazy(async () => {
  const module = await import('../../routes/$id.$/components/DesktopRoomView');
  return { default: module.DesktopRoomView };
});

// This owner stays at one position above the outlet. Never portal/reparent
// provider iframes: moving their DOM nodes can reset playback too.
export function RoomSession() {
  const router = useRouter();
  const navigate = useNavigate();
  const snapshot = useSyncExternalStore(
    router.subscribe,
    router.getSnapshot,
    router.getSnapshot,
  );
  const data = useLoaderData<RoomLoaderData>();
  const active =
    snapshot.path === '/:id/*' && !snapshot.error && Boolean(data?.room);
  const enabled = usePersistentPlayerStore((state) => state.enabled);
  const rootData = useAppRootData();
  const isDesktop = Boolean(rootData?.desktop);
  const isFloatingWindow = Boolean(rootData?.floating);
  // Desktop: the room always keeps playing while you browse the app. With the
  // floating player setting on, leaving the room pops the player out into the
  // floating window instead of the in-app mini player.
  const floatOut = isDesktop && !isFloatingWindow && enabled;
  const retain = isDesktop ? !isFloatingWindow && !floatOut : enabled;
  const [retained, setRetained] = useState<RoomLoaderData | null>(null);
  const current = active ? data : retain ? retained : null;
  const heartbeat = usePlaybackHeartbeat(
    current?.room.id,
    trackBrowserPlayback,
  );
  const hasRoom = Boolean(current);
  // Client navigation already loaded the view. Render it in the snapshot
  // instead of suspending for a second import. Keep the same component for
  // the session, including an initial SSR load and a docked player.
  const RoomView = useMemo(() => {
    if (isDesktop) return DesktopRoomView;
    return (hasRoom && getLoadedWebRoomView()) || WebRoomView;
  }, [hasRoom, isDesktop]);
  const lastRoomRef = useRef<{ id: string; name: string } | null>(null);
  const prevFloatOutRef = useRef(floatOut);
  const setActiveRoomId = usePersistentPlayerStore(
    (state) => state.setActiveRoomId,
  );

  const openFloatingWindow = useCallback(
    async (room: { id: string; name: string }) => {
      const bridge = desktopBridge();
      if (!bridge) return;
      useDesktopUiStore.getState().setFloatingRoom(room);
      const [err] = await safeWrapAsync(bridge.floating('open', room.id));
      if (err) {
        useDesktopUiStore.getState().setFloatingRoom(null);
        showToast('Could not open floating player', 'error');
      }
    },
    [],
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
    const prevFloatOut = prevFloatOutRef.current;
    prevFloatOutRef.current = floatOut;

    if (isFloatingWindow) return;

    const bridge = desktopBridge();

    if (active && roomId) {
      lastRoomRef.current = { id: roomId, name: roomName ?? roomId };
      // Never show a room preview or floating player window while already inside a room.
      if (useRoomPreviewStore.getState().room) {
        useRoomPreviewStore.getState().close();
      }
      if (useDesktopUiStore.getState().floatingRoom) {
        useDesktopUiStore.getState().setFloatingRoom(null);
      }
      if (bridge) {
        void safeWrapAsync(bridge.floating('close'));
      }
      return;
    }

    if (floatOut) {
      const room = lastRoomRef.current;
      if (!room) return;
      lastRoomRef.current = null;
      void openFloatingWindow(room);
      return;
    }

    if (prevFloatOut && useDesktopUiStore.getState().floatingRoom) {
      useDesktopUiStore.getState().setFloatingRoom(null);
      if (bridge) {
        void safeWrapAsync(bridge.floating('close'));
      }
    }
  }, [
    active,
    roomId,
    roomName,
    floatOut,
    isFloatingWindow,
    openFloatingWindow,
  ]);

  const handlePopOut = useCallback(() => {
    if (!current || isFloatingWindow) return;
    const room = { id: current.room.id, name: current.room.name };
    lastRoomRef.current = null;
    setRetained(null);
    void openFloatingWindow(room);
    if (active) {
      void navigate('/library');
    }
  }, [active, current, isFloatingWindow, navigate, openFloatingWindow]);

  const canPopOut = isDesktop && !isFloatingWindow && Boolean(desktopBridge());

  return (
    <Suspense fallback={null}>
      <PlaybackActivityProvider value={heartbeat}>
        {current && (
          <RoomView
            loaderData={current}
            minimized={!active}
            persistent={isDesktop || enabled}
            floating={isFloatingWindow}
            {...(canPopOut && { onPopOut: handlePopOut })}
            onClose={() => {
              lastRoomRef.current = null;
              setRetained(null);
            }}
          />
        )}
      </PlaybackActivityProvider>
    </Suspense>
  );
}
