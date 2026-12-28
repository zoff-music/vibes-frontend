import type {
  PlaybackStateV2,
  PlaylistItem,
  RoomType,
  RoomV2,
} from '@vibes/models';
import { usePlaybackStore, useQueueStore, useRoomStore } from '@vibes/shared';
import { useCallback, useEffect, useRef, useState } from 'react';
import { roomNotFoundError } from '@/constants/room';
import { useTvRoomEvents } from '@/hooks/use-tv-room-events';
import { subscribeToAppVisibility } from '@/lib/app-visibility';
import { applyRoomSnapshot } from '@/lib/apply-room-snapshot';
import { loadRoom as loadRoomRequest } from '@/requests/load-room';
import {
  type CreateRoomInput,
  updateRoomCreation,
} from '@/requests/update-room-creation';
import {
  type RecentTvRoom,
  rememberRecentTvRoom,
  type TvRoomTypeFilter,
} from '@/utils/recent-rooms';

export type RoomJoinResult = 'error' | 'joined' | 'notFound';

export interface TvSessionActions {
  changeRoomType: (roomType: TvRoomTypeFilter) => void;
  joinOrCreateRoom: (name: string) => Promise<void>;
  generateRoom: (prompt: string) => Promise<void>;
  leaveRoom: () => void;
  loadRoom: (roomId: string) => Promise<RoomJoinResult>;
}

export interface TvSessionState {
  roomType: TvRoomTypeFilter;
  error: string;
  hydrating: boolean;
  listenerCount: number;
  loading: boolean;
  playback: PlaybackStateV2;
  recentRooms: RecentTvRoom[];
  room: RoomV2 | null;
  roomId: string;
  playlistItems: PlaylistItem[];
}

export type TvSession = readonly [TvSessionState, TvSessionActions];

interface TvSessionStart {
  roomId?: string;
  roomType?: TvRoomTypeFilter;
  recentRooms?: RecentTvRoom[];
}

export function useTvSession(start: TvSessionStart = {}): TvSession {
  const [initialRoom] = useState(start.roomId);
  const [openingLink, setOpeningLink] = useState(Boolean(initialRoom));
  const [roomType, setRoomType] = useState<TvRoomTypeFilter>(
    start.roomType ?? 'ALL',
  );
  const [recentRooms, setRecentRooms] = useState<RecentTvRoom[]>(
    start.recentRooms ?? [],
  );
  const [roomId, setRoomId] = useState('');
  const [requestError, setRequestError] = useState('');
  const [loading, setLoading] = useState(false);
  const pending = useRef<AbortController | null>(null);
  const room = useRoomStore((state) => state.room);
  const listenerCount = useRoomStore((state) => state.usersCount);
  const playlistItems = useQueueStore((state) => state.playlistItems);
  const playback = usePlaybackStore((state) => state.authoritativePlayback);

  const changeRoomType = (nextType: TvRoomTypeFilter) => {
    if (nextType === roomType) return;
    setRoomType(nextType);
    setRequestError('');
  };

  const beginJoin = useCallback(() => {
    pending.current?.abort();
    const request = new AbortController();
    pending.current = request;
    setRequestError('');
    setLoading(true);
    return request.signal;
  }, []);

  const loadRoom = useCallback(
    async (nextRoomId: string): Promise<RoomJoinResult> => {
      const normalizedRoomId = nextRoomId.trim();

      if (!normalizedRoomId) {
        setRequestError('Enter a room name.');

        return 'error';
      }

      const signal = beginJoin();
      const result = await loadRoomRequest({
        params: { id: normalizedRoomId },
        signal,
      });
      if (signal.aborted) return 'error';
      pending.current = null;
      setLoading(false);

      if (result.error === roomNotFoundError) {
        setRequestError('That room does not exist yet.');

        return 'notFound';
      }

      if (result.error || !result.data) {
        setRequestError(result.error || 'Could not find that room.');

        return 'error';
      }

      const loadedRoom = result.data.room;
      applyRoomSnapshot(result.data);
      setRoomId(loadedRoom.id);
      setRecentRooms((current) =>
        rememberRecentTvRoom(current, {
          id: loadedRoom.id,
          name: loadedRoom.name,
          roomType: loadedRoom.roomType,
        }),
      );
      setRequestError('');

      return 'joined';
    },
    [beginJoin],
  );

  // A room link can open without downloading the landing screen directory.
  useEffect(() => {
    if (!initialRoom) return;
    let active = true;
    void loadRoom(initialRoom).then(() => {
      if (active) setOpeningLink(false);
    });
    return () => {
      active = false;
    };
  }, [initialRoom, loadRoom]);

  const refreshRoom = useCallback(async () => {
    // Resume and SSE reconnect may arrive together. Refresh silently once.
    if (!roomId || pending.current) return;
    const request = new AbortController();
    pending.current = request;
    const result = await loadRoomRequest({
      params: { id: roomId },
      signal: request.signal,
    });
    if (request.signal.aborted) return;
    pending.current = null;
    if (result.error || !result.data) {
      setRequestError(result.error || 'Could not refresh the room.');
      return;
    }
    applyRoomSnapshot(result.data);
    setRequestError('');
  }, [roomId]);

  useTvRoomEvents(roomId, refreshRoom);

  useEffect(() => {
    if (!roomId) return;
    return subscribeToAppVisibility((visible) => {
      if (visible) void refreshRoom();
    });
  }, [roomId, refreshRoom]);

  useEffect(
    () => () => {
      pending.current?.abort();
      usePlaybackStore.getState().clearPlaybackState();
    },
    [],
  );

  const creationRoomType: RoomType = roomType === 'WATCH' ? 'WATCH' : 'MUSIC';

  const createAndJoin = async (input: CreateRoomInput) => {
    const signal = beginJoin();
    const result = await updateRoomCreation({ input, params: {}, signal });
    if (signal.aborted) return;
    pending.current = null;
    if (result.error || !result.data) {
      setLoading(false);
      setRequestError(result.error || 'Could not create the room.');
      return;
    }
    await loadRoom(result.data.roomId);
  };

  const generateRoom = (prompt: string) =>
    createAndJoin({ intent: 'generate', prompt, roomType: creationRoomType });

  const joinOrCreateRoom = async (name: string) => {
    const status = await loadRoom(name);
    if (status !== 'notFound') return;
    await createAndJoin({ intent: 'create', name, roomType: creationRoomType });
  };

  const leaveRoom = useCallback(() => {
    pending.current?.abort();
    pending.current = null;
    setLoading(false);
    setRoomId('');
    setRequestError('');
    useRoomStore.getState().reset();
    useQueueStore.getState().setPlaylistItems([]);
    usePlaybackStore.getState().clearPlaybackState();
  }, []);

  return [
    {
      error: requestError,
      roomType,
      hydrating: openingLink,
      listenerCount,
      loading,
      playback,
      recentRooms,
      room,
      roomId,
      playlistItems,
    },
    { changeRoomType, joinOrCreateRoom, generateRoom, leaveRoom, loadRoom },
  ];
}
