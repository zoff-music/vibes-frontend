import type { PlaylistItem, RoomSnapshot, RoomV2 } from '@vibes/models';
import { synchronizeServerClock } from '@vibes/shared';
import { useRequestSignal } from '@vibes/shared/use-request';
import { useCallback, useMemo, useRef, useState } from 'react';
import { loadRoom } from '@/requests/load-room';
import { openRoom } from '@/requests/open-room';
import { useAppResume } from './use-app-resume';
import { useControllerSession } from './use-controller-session';
import { useMobileRoomEvents } from './use-mobile-room-events';
import { usePlaybackRuntime } from './use-playback-runtime';

type RoomJoinResult = 'error' | 'joined' | 'notFound';

export interface RoomActions {
  joinRoom: (name: string, password?: string) => Promise<RoomJoinResult>;
  leaveRoom: () => void;
  refresh: () => Promise<void>;
  setError: (message: string) => void;
  setRoomAdmin: (id: string, isAdmin: boolean) => void;
  startGeneratedRoom: (id: string) => Promise<RoomJoinResult>;
}

export function useMobileRoomSession(setError: (message: string) => void) {
  const [room, setRoom] = useState<RoomV2 | null>(null);
  const [playlistItems, setPlaylistItems] = useState<PlaylistItem[]>([]);
  const [loading, setLoading] = useState(false);
  const roomId = room?.id ?? '';
  const roomModeRef = useRef<RoomV2['mode'] | null>(null);
  const pendingGeneratedRoomRef = useRef('');
  const adminRoom = useRef('');
  const activeRoom = useRef('');
  const opening = useRef(false);
  const [cancel, start] = useRequestSignal();
  const [playback, playbackActions] = usePlaybackRuntime({
    roomId,
    roomModeRef,
    setError,
  });
  const { applyPlaybackUpdate, clearLocalOverrides, clearPlayback } =
    playbackActions;

  const leaveRoom = useCallback(() => {
    cancel();
    opening.current = false;
    activeRoom.current = '';
    adminRoom.current = '';
    pendingGeneratedRoomRef.current = '';
    roomModeRef.current = null;
    setLoading(false);
    setRoom(null);
    setPlaylistItems([]);
    clearPlayback();
    setError('');
  }, [cancel, clearPlayback, setError]);

  const [controllerRemote, controllerActions] = useControllerSession({
    leaveRoom,
    setError,
  });
  const { clearControllerRemote } = controllerActions;
  const setRoomAdmin = useCallback((id: string, isAdmin: boolean) => {
    if (id !== activeRoom.current) return;
    adminRoom.current = isAdmin ? id : '';
    setRoom((current) =>
      current?.id === id ? { ...current, isAdmin } : current,
    );
  }, []);

  const applyRoomUpdate = useCallback((next: RoomV2) => {
    if (next.id !== activeRoom.current) return;
    roomModeRef.current = next.mode;
    setRoom({
      ...next,
      ...(next.hasPassword && { isAdmin: adminRoom.current === next.id }),
      ...(pendingGeneratedRoomRef.current === next.id && {
        isGenerating: true,
      }),
    });
  }, []);

  const applySnapshot = useCallback(
    (snapshot: RoomSnapshot) => {
      applyRoomUpdate(snapshot.room);
      setPlaylistItems(snapshot.playlistItems);
      synchronizeServerClock(snapshot.playback.serverTimeMs);
      applyPlaybackUpdate(snapshot.playback);
    },
    [applyPlaybackUpdate, applyRoomUpdate],
  );

  const refresh = useCallback(async () => {
    // Ignore callbacks from a previous room and never supersede a join.
    if (!roomId || roomId !== activeRoom.current || opening.current) return;
    const signal = start();
    const { data, error } = await loadRoom(roomId, signal);
    if (signal.aborted) return;
    if (!data) {
      setError(error || 'Could not refresh room.');
      return;
    }
    if (
      !data.room.isGenerating &&
      (data.playlistItems.length || data.room.generationError)
    )
      pendingGeneratedRoomRef.current = '';
    applySnapshot(data);
    setError('');
  }, [applySnapshot, roomId, setError, start]);
  useAppResume(roomId ? refresh : null);

  const joinRoom = useCallback(
    async (
      name: string,
      password = '',
      generated = false,
    ): Promise<RoomJoinResult> => {
      const normalized = name.trim();
      if (!normalized) {
        setError('Enter a room name.');
        return 'error';
      }

      const signal = start();
      opening.current = true;
      setLoading(true);
      const result = await openRoom(normalized, password, signal);
      if (signal.aborted) return 'error';
      opening.current = false;
      setLoading(false);
      if (result.status !== 'joined') {
        setError(
          result.status === 'notFound' ? 'Room not found.' : result.message,
        );
        return result.status;
      }

      const { snapshot, warning } = result;
      const { id, isAdmin } = snapshot.room;
      activeRoom.current = id;
      adminRoom.current = isAdmin ? id : '';
      pendingGeneratedRoomRef.current = generated ? id : '';
      clearLocalOverrides();
      applySnapshot(snapshot);
      setError(warning);
      void clearControllerRemote();
      return 'joined';
    },
    [
      applySnapshot,
      clearControllerRemote,
      clearLocalOverrides,
      setError,
      start,
    ],
  );

  const startGeneratedRoom = useCallback(
    (id: string) =>
      joinRoom(id.trim().toLowerCase().replace(/\s+/g, '-'), '', true),
    [joinRoom],
  );

  const members = useMobileRoomEvents({
    roomId,
    room,
    pendingGeneratedRoomRef,
    applyPlaybackUpdate,
    applyRoomUpdate,
    setPlaylistItems,
    setRoom,
  });

  const roomActions = useMemo<RoomActions>(
    () => ({
      joinRoom,
      leaveRoom,
      refresh,
      setRoomAdmin,
      setError,
      startGeneratedRoom,
    }),
    [joinRoom, leaveRoom, refresh, setRoomAdmin, setError, startGeneratedRoom],
  );

  return [
    {
      room,
      roomId,
      playlistItems,
      loading,
      members,
      controllerRemote,
      playback,
    },
    { roomActions, controllerActions, playbackActions },
  ] as const;
}
