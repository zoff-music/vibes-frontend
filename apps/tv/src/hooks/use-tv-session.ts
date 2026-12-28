import type {
  PlaybackStateV2,
  PlaylistItem,
  RoomType,
  RoomV2,
} from '@vibes/models';
import { usePlaybackStore, useQueueStore, useRoomStore } from '@vibes/shared';
import { useMutation, useRequest } from '@vibes/shared/use-request';
import { useCallback, useEffect, useRef, useState } from 'react';
import { roomNotFoundError } from '@/constants/room';
import { useTvRoomEvents } from '@/hooks/use-tv-room-events';
import { subscribeToAppVisibility } from '@/lib/app-visibility';
import { applyRoomSnapshot } from '@/lib/apply-room-snapshot';
import { loadRoom as loadRoomRequest } from '@/requests/load-room';
import { updateRoomCreation } from '@/requests/update-room-creation';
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
  const [roomLoading, readRoom] = useRequest(loadRoomRequest);
  const [creating, create] = useMutation(updateRoomCreation);
  const roomRequest = useRef(0);
  const room = useRoomStore((state) => state.room);
  const listenerCount = useRoomStore((state) => state.usersCount);
  const playlistItems = useQueueStore((state) => state.playlistItems);
  const playback = usePlaybackStore((state) => state.authoritativePlayback);

  const changeRoomType = (nextType: TvRoomTypeFilter) => {
    if (nextType === roomType) return;
    setRoomType(nextType);
    setRequestError('');
  };

  const loadRoom = useCallback(
    async (nextRoomId: string): Promise<RoomJoinResult> => {
      const normalizedRoomId = nextRoomId.trim();

      if (!normalizedRoomId) {
        setRequestError('Enter a room name.');

        return 'error';
      }

      const requestId = roomRequest.current + 1;
      roomRequest.current = requestId;
      setRequestError('');
      const result = await readRoom({
        params: { id: normalizedRoomId },
      });

      if (requestId !== roomRequest.current) return 'error';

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
    [readRoom],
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
    if (!roomId || roomLoading) return;
    const requestId = ++roomRequest.current;
    const result = await readRoom({ params: { id: roomId } });

    if (requestId !== roomRequest.current) return;
    if (result.error || !result.data) {
      setRequestError(result.error || 'Could not refresh the room.');
      return;
    }
    applyRoomSnapshot(result.data);
    setRequestError('');
  }, [readRoom, roomId, roomLoading]);

  useTvRoomEvents(roomId, refreshRoom);

  useEffect(() => {
    if (!roomId) return;
    return subscribeToAppVisibility((visible) => {
      if (visible) void refreshRoom();
    });
  }, [roomId, refreshRoom]);

  useEffect(
    () => () => {
      roomRequest.current += 1;
      usePlaybackStore.getState().clearPlaybackState();
    },
    [],
  );

  const creationRoomType: RoomType = roomType === 'WATCH' ? 'WATCH' : 'MUSIC';

  const generateRoom = async (prompt: string) => {
    const requestId = ++roomRequest.current;
    setRequestError('');
    const result = await create({
      intent: 'generate',
      prompt,
      roomType: creationRoomType,
    });
    if (requestId !== roomRequest.current) return;
    if (result.error || !result.data) {
      setRequestError(result.error || 'Could not generate the room.');
      return;
    }
    await loadRoom(result.data.roomId);
  };

  const joinOrCreateRoom = async (name: string) => {
    const status = await loadRoom(name);
    if (status !== 'notFound') return;

    const requestId = ++roomRequest.current;
    setRequestError('');
    const result = await create({
      intent: 'create',
      name,
      roomType: creationRoomType,
    });
    if (requestId !== roomRequest.current) return;
    if (result.error || !result.data) {
      setRequestError(result.error || 'Could not create the room.');
      return;
    }
    await loadRoom(result.data.roomId);
  };

  const leaveRoom = useCallback(() => {
    roomRequest.current += 1;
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
      loading: roomLoading || creating,
      playback,
      recentRooms,
      room,
      roomId,
      playlistItems,
    },
    { changeRoomType, joinOrCreateRoom, generateRoom, leaveRoom, loadRoom },
  ];
}
