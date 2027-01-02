import type { RoomSessionData } from '@vibes/models';
import { safeWrapAsync, showToast } from '@vibes/shared';
import { usePersistentPlayerStore } from '@vibes/shared/room-library';
import { useRequestSignal } from '@vibes/shared/use-request';
import { createRoomPageUrl } from '@vibes/ui/shared';
import { useCallback, useEffect, useRef, useState } from 'preact/hooks';
import { readRoom } from '../requests/room';
import { useDesktopUiStore } from '../stores/desktopUiStore';
import { useRoomPreviewStore } from '../stores/roomPreviewStore';
import { desktopBridge, publicUrl } from '../utils/desktopBridge';
import { currentRoomId, navigate } from '../utils/navigation';

export function useRoomSession(roomId: string | null, floating: boolean) {
  const [session, setSession] = useState<RoomSessionData | null>(null);
  const [failure, setFailure] = useState<{
    id: string;
    message: string;
  } | null>(null);
  const [cancel, start] = useRequestSignal();
  const useFloatingWindow = usePersistentPlayerStore((state) => state.enabled);
  const active = roomId ?? session?.room.id ?? null;
  const mounted = useRef<string | null>(null);
  // Changing panels leaves the room request, subscriptions and player intact.
  const refresh = useCallback(async () => {
    if (!active) return;
    const signal = start();
    const reconnect = mounted.current === active;
    if (!reconnect) {
      mounted.current = null;
      setSession(null);
    }
    setFailure(null);
    const result = await readRoom(active, signal, reconnect);
    if (signal.aborted) return;
    if (result.status === 'ready') {
      mounted.current = active;
      setSession({
        ...result.session,
        pageUrl: createRoomPageUrl(publicUrl(location.href), active),
      });
      return;
    }
    if (reconnect) {
      showToast('Could not refresh the room. Reconnecting…', 'error');
      return;
    }
    if (result.status === 'resolved' && result.id !== active) {
      const url = new URL(location.href);
      url.pathname = `/${encodeURIComponent(result.id)}`;
      navigate(url.href, { replace: true });
      return;
    }
    if (result.status === 'missing' && !floating) {
      const search = new URLSearchParams({ name: active });
      if (new URLSearchParams(location.search).get('type') === 'watch')
        search.set('type', 'watch');
      navigate(`/rooms/create?${search}`, { replace: true });
      return;
    }
    const message =
      result.status === 'failed' && result.response.status === 429
        ? 'Too many requests. Please try again shortly.'
        : 'Could not open this room.';
    setFailure({ id: active, message });
  }, [active, floating, start]);

  useEffect(() => {
    void refresh();
    return cancel;
  }, [refresh, cancel]);

  const current = session && session.room.id === active ? session : null;
  const id = current?.room.id;
  useEffect(() => {
    const store = usePersistentPlayerStore.getState();
    store.setActiveRoomId(id ?? null);
    return () => store.setActiveRoomId(null);
  }, [id]);

  const close = useCallback(() => {
    cancel();
    mounted.current = null;
    setSession(null);
  }, [cancel]);

  const popOut = useCallback(async () => {
    const bridge = desktopBridge();
    if (!current || floating || !bridge) return;
    const ui = useDesktopUiStore.getState();
    const { id, name } = current.room;
    if (ui.floatingRoom) return;
    ui.setFloatingRoom({ id, name });
    const [error] = await safeWrapAsync(bridge.floating('open', id));
    if (useDesktopUiStore.getState().floatingRoom?.id !== id) return;
    if (error) {
      ui.setFloatingRoom(null);
      showToast('Could not open floating player', 'error');
      return;
    }
    // The native window can finish opening after the user changes rooms.
    const target = currentRoomId(location.pathname);
    if (mounted.current !== id || (target && target !== id)) {
      ui.setFloatingRoom(null);
      void safeWrapAsync(bridge.floating('close'));
      return;
    }
    close();
    if (target === id) navigate('/library');
  }, [close, current, floating]);

  useEffect(() => {
    if (floating || !roomId) return;
    useRoomPreviewStore.getState().close();
    useDesktopUiStore.getState().setFloatingRoom(null);
    const bridge = desktopBridge();
    if (bridge?.floating) void safeWrapAsync(bridge.floating('close'));
  }, [roomId, floating]);

  useEffect(() => {
    if (!floating && !roomId && useFloatingWindow && current) void popOut();
  }, [roomId, floating, current, popOut, useFloatingWindow]);

  return {
    current,
    refresh,
    close,
    popOut,
    error: failure?.id === roomId ? failure.message : null,
  };
}
