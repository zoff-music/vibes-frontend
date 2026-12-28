import type {
  PlaybackStateV2,
  PlaylistItem,
  Providers,
  RemotePairingV2,
  RemoteStatusV2,
  RoomMembers,
  RoomV2,
} from '@vibes/models';
import { synchronizeServerClock } from '@vibes/shared';
import {
  createContext,
  type PropsWithChildren,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useToast } from '@/components/toast';
import { useAppResume } from '@/hooks/use-app-resume';
import {
  type ControllerRemoteSession,
  type ControllerSessionActions,
  useControllerSession,
} from '@/hooks/use-controller-session';
import { useMachineRemote } from '@/hooks/use-machine-remote';
import { useMobileRoomEvents } from '@/hooks/use-mobile-room-events';
import { usePlaybackRuntime } from '@/hooks/use-playback-runtime';
import { usePlayerPreference } from '@/hooks/use-player-preference';
import { normalizeMobileRoom } from '@/lib/mobile-content';
import { useInitialData } from '@/providers/initial-data-provider';
import { loadRoom } from '@/requests/load-room';
import { updateRoomSession } from '@/requests/update-room-session';

interface PlaybackActions {
  observeLocalPlaybackPosition: (positionMs: number) => void;
  resetLocalPlayback: () => Promise<void>;
  setLocalPlaying: (isPlaying: boolean, positionMs?: number) => void;
  setLocalPlaybackAligned: (isAligned: boolean) => void;
  setLocalPlaybackPosition: (positionMs: number) => void;
  setPlayerEnabled: (enabled: boolean) => Promise<void>;
}

interface RoomActions {
  forgetRoomAdminPassword: (roomId: string) => Promise<void>;
  leaveRoom: () => void;
  refresh: () => Promise<void>;
  rememberRoomAdminPassword: (
    roomId: string,
    password: string,
  ) => Promise<void>;
  setError: (message: string) => void;
  setRoomId: (roomId: string, password?: string) => Promise<RoomJoinResult>;
  startGeneratedRoom: (roomId: string) => Promise<RoomJoinResult>;
}

interface PlaybackSessionState {
  authoritativePlayback: PlaybackStateV2 | null;
  hasLocalPlaybackChanges: boolean;
  hasLocalPlaybackPositionDrift: boolean;
  playback: PlaybackStateV2 | null;
  playbackResetVersion: number;
  playerEnabled: boolean;
  playerPreferenceLoaded: boolean;
}

interface RoomSessionState {
  members?: RoomMembers;
  controllerRemote: ControllerRemoteSession | null;
  loading: boolean;
  providers: Providers;
  room: RoomV2 | null;
  roomId: string;
  playlistItems: PlaylistItem[];
}

export type RoomJoinResult = 'error' | 'joined' | 'notFound';

const ControllerSessionActionsContext =
  createContext<ControllerSessionActions | null>(null);
const PlaybackActionsContext = createContext<PlaybackActions | null>(null);
const RoomActionsContext = createContext<RoomActions | null>(null);
const PlaybackSessionContext = createContext<PlaybackSessionState | null>(null);
const RoomSessionContext = createContext<RoomSessionState | null>(null);

interface RoomNavigationState {
  addLabel: string;
  canAddPlaylistItems: boolean;
  hasRoom: boolean;
}

interface MachineRemoteState {
  disableMachineRemote: () => Promise<void>;
  enableMachineRemote: () => Promise<void>;
  machinePairing: RemotePairingV2 | null;
  machineRemote: RemoteStatusV2 | null;
}

const RoomNavigationContext = createContext<RoomNavigationState | null>(null);
const MachineRemoteContext = createContext<MachineRemoteState | null>(null);

export function AppProvider({ children }: PropsWithChildren) {
  const opening = useRef<AbortController | null>(null);
  const refreshing = useRef<AbortController | null>(null);
  const activeRoomId = useRef('');
  const { showToast } = useToast();
  const [roomId, setRoomIdValue] = useState('');
  const [room, setRoom] = useState<RoomV2 | null>(null);
  const [playlistItems, setPlaylistItems] = useState<PlaylistItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const discovery = useInitialData().discovery;
  const providers = discovery?.providers ?? [];
  const [playerPreference, setPlayerEnabled] = usePlayerPreference();
  const {
    enabled: playerEnabled,
    loaded: playerPreferenceLoaded,
    warning: playerPreferenceWarning,
  } = playerPreference;
  const roomModeRef = useRef<RoomV2['mode'] | null>(null);
  const pendingGeneratedRoomRef = useRef('');
  const authenticatedRoomIdsRef = useRef(new Set<string>());
  const [
    {
      authoritativePlayback,
      hasLocalPlaybackChanges,
      hasLocalPlaybackPositionDrift,
      playback,
      playbackRef,
      playbackResetVersion,
    },
    {
      applyPlaybackUpdate,
      clearLocalOverrides,
      clearPlayback,
      observeLocalPlaybackPosition,
      resetLocalPlayback,
      setLocalPlaybackAligned,
      setLocalPlaybackPosition,
      setLocalPlaying,
    },
  ] = usePlaybackRuntime({ roomId, roomModeRef, setError });
  useEffect(() => {
    showToast(error);
  }, [error, showToast]);

  useEffect(() => {
    if (discovery?.warning) showToast(discovery.warning);
  }, [discovery?.warning, showToast]);

  useEffect(() => {
    if (playerPreferenceWarning) showToast(playerPreferenceWarning);
  }, [playerPreferenceWarning, showToast]);

  const rememberRoomAdminPassword = useCallback(
    async (adminRoomId: string, password: string) => {
      if (!password) return;

      authenticatedRoomIdsRef.current.add(adminRoomId);
      setRoom((currentRoom) => {
        if (currentRoom?.id !== adminRoomId) return currentRoom;

        return { ...currentRoom, isAdmin: true };
      });
    },
    [],
  );

  const forgetRoomAdminPassword = useCallback(async (adminRoomId: string) => {
    authenticatedRoomIdsRef.current.delete(adminRoomId);
    setRoom((currentRoom) => {
      if (currentRoom?.id !== adminRoomId) return currentRoom;

      return { ...currentRoom, isAdmin: false };
    });
  }, []);

  const cancelRoomRequests = useCallback(() => {
    opening.current?.abort();
    refreshing.current?.abort();
    opening.current = null;
    refreshing.current = null;
  }, []);

  useEffect(() => cancelRoomRequests, [cancelRoomRequests]);

  const leaveRoom = useCallback(() => {
    cancelRoomRequests();
    activeRoomId.current = '';
    setLoading(false);
    pendingGeneratedRoomRef.current = '';
    setRoomIdValue('');
    setRoom(null);
    setPlaylistItems([]);
    roomModeRef.current = null;
    clearPlayback();
    setError('');
  }, [cancelRoomRequests, clearPlayback]);

  const { controllerRemote, controllerActions, resetController } =
    useControllerSession({ leaveRoom, setError });

  const applyRoomUpdate = useCallback((incomingRoom: RoomV2) => {
    let nextRoom = getLocallyAuthorizedRoom(
      normalizeMobileRoom(incomingRoom),
      authenticatedRoomIdsRef.current.has(incomingRoom.id),
    );

    if (pendingGeneratedRoomRef.current === incomingRoom.id) {
      nextRoom = { ...nextRoom, isGenerating: true };
    }

    roomModeRef.current = nextRoom.mode;
    setRoom(nextRoom);
  }, []);

  const refresh = useCallback(async () => {
    if (!roomId || roomId !== activeRoomId.current || opening.current) return;

    refreshing.current?.abort();
    const request = new AbortController();
    refreshing.current = request;
    const result = await loadRoom({
      params: { id: roomId },
      signal: request.signal,
    });
    if (request.signal.aborted) return;
    refreshing.current = null;

    if (!result.data) {
      setError(result.error || 'Could not refresh room.');

      return;
    }

    const snapshot = result.data;

    const generationPending = pendingGeneratedRoomRef.current === roomId;

    if (
      generationPending &&
      !snapshot.room.isGenerating &&
      (snapshot.playlistItems.length > 0 ||
        Boolean(snapshot.room.generationError))
    ) {
      pendingGeneratedRoomRef.current = '';
    }

    applyRoomUpdate(snapshot.room);
    setPlaylistItems(snapshot.playlistItems);
    synchronizeServerClock(snapshot.playback.serverTimeMs);
    applyPlaybackUpdate(snapshot.playback);
    setError('');
  }, [applyPlaybackUpdate, applyRoomUpdate, roomId]);

  useAppResume(refresh);

  const setRoomId = useCallback(
    async (nextRoomId: string, password = '') => {
      const normalized = nextRoomId.trim();

      if (!normalized) {
        setError('Enter a room name.');

        return 'error';
      }

      if (
        pendingGeneratedRoomRef.current &&
        pendingGeneratedRoomRef.current !== normalized
      ) {
        pendingGeneratedRoomRef.current = '';
      }

      cancelRoomRequests();
      const request = new AbortController();
      opening.current = request;
      setLoading(true);
      const result = await updateRoomSession({
        input: { intent: 'open', ...(password ? { password } : {}) },
        params: { id: normalized },
        signal: request.signal,
      });
      if (request.signal.aborted) return 'error';
      opening.current = null;
      setLoading(false);

      if (result.data?.intent !== 'joined') {
        const notFound = result.error === roomNotFoundError;
        setError(notFound ? 'Room not found.' : result.error);

        return notFound ? 'notFound' : 'error';
      }

      const { snapshot, warning } = result.data;
      activeRoomId.current = snapshot.room.id;
      setRoomIdValue(snapshot.room.id);

      if (snapshot.room.isAdmin) {
        authenticatedRoomIdsRef.current.add(snapshot.room.id);
      } else {
        authenticatedRoomIdsRef.current.delete(snapshot.room.id);
      }

      clearLocalOverrides();
      applyRoomUpdate(snapshot.room);
      setPlaylistItems(snapshot.playlistItems);
      synchronizeServerClock(snapshot.playback.serverTimeMs);
      applyPlaybackUpdate(snapshot.playback);
      setError(warning);
      resetController();

      return 'joined';
    },
    [
      applyPlaybackUpdate,
      applyRoomUpdate,
      clearLocalOverrides,
      resetController,
      cancelRoomRequests,
    ],
  );

  const startGeneratedRoom = useCallback(
    async (generatedRoomId: string) => {
      const normalized = generatedRoomId
        .trim()
        .toLowerCase()
        .replace(/\s+/g, '-');
      pendingGeneratedRoomRef.current = normalized;
      const result = await setRoomId(normalized);

      if (
        result !== 'joined' &&
        pendingGeneratedRoomRef.current === normalized
      ) {
        pendingGeneratedRoomRef.current = '';
      }

      return result;
    },
    [setRoomId],
  );

  const [
    { machinePairing, machineRemote },
    { disableMachineRemote, enableMachineRemote },
  ] = useMachineRemote({
    onRoomChange: setRoomId,
    playbackRef,
    roomId,
    roomMode: room?.mode,
    setError,
    setLocalPlaying,
  });

  const members = useMobileRoomEvents({
    roomId,
    room,
    pendingGeneratedRoomRef,
    applyPlaybackUpdate,
    applyRoomUpdate,
    setPlaylistItems,
    setRoom,
  });

  const playbackActionsValue = useMemo<PlaybackActions>(
    () => ({
      observeLocalPlaybackPosition,
      resetLocalPlayback,
      setLocalPlaying,
      setLocalPlaybackAligned,
      setLocalPlaybackPosition,
      setPlayerEnabled,
    }),
    [
      observeLocalPlaybackPosition,
      resetLocalPlayback,
      setLocalPlaying,
      setLocalPlaybackAligned,
      setLocalPlaybackPosition,
      setPlayerEnabled,
    ],
  );
  const roomActionsValue = useMemo<RoomActions>(
    () => ({
      forgetRoomAdminPassword,
      leaveRoom,
      refresh,
      rememberRoomAdminPassword,
      setError,
      setRoomId,
      startGeneratedRoom,
    }),
    [
      forgetRoomAdminPassword,
      leaveRoom,
      refresh,
      rememberRoomAdminPassword,
      setRoomId,
      startGeneratedRoom,
    ],
  );
  const playbackSessionValue = useMemo<PlaybackSessionState>(
    () => ({
      authoritativePlayback,
      hasLocalPlaybackChanges,
      hasLocalPlaybackPositionDrift,
      playback,
      playbackResetVersion,
      playerEnabled,
      playerPreferenceLoaded,
    }),
    [
      authoritativePlayback,
      hasLocalPlaybackChanges,
      hasLocalPlaybackPositionDrift,
      playback,
      playbackResetVersion,
      playerEnabled,
      playerPreferenceLoaded,
    ],
  );
  const roomSessionValue = useMemo<RoomSessionState>(
    () => ({
      ...(members && { members }),
      controllerRemote,
      loading,
      providers,
      room,
      roomId,
      playlistItems,
    }),
    [
      members,
      controllerRemote,
      loading,
      providers,
      room,
      roomId,
      playlistItems,
    ],
  );

  const hasRoom = Boolean(room);
  const canAddPlaylistItems = hasRoom || Boolean(controllerRemote?.roomId);
  let addLabel = 'Add item';

  if (room) {
    addLabel = room.roomType === 'WATCH' ? 'Add video' : 'Add song';
  }

  const roomNavigationValue = useMemo<RoomNavigationState>(
    () => ({ addLabel, canAddPlaylistItems, hasRoom }),
    [addLabel, canAddPlaylistItems, hasRoom],
  );
  const machineRemoteValue = useMemo<MachineRemoteState>(
    () => ({
      disableMachineRemote,
      enableMachineRemote,
      machinePairing,
      machineRemote,
    }),
    [disableMachineRemote, enableMachineRemote, machinePairing, machineRemote],
  );

  return (
    <RoomNavigationContext.Provider value={roomNavigationValue}>
      <MachineRemoteContext.Provider value={machineRemoteValue}>
        <ControllerSessionActionsContext.Provider value={controllerActions}>
          <RoomActionsContext.Provider value={roomActionsValue}>
            <PlaybackActionsContext.Provider value={playbackActionsValue}>
              <PlaybackSessionContext.Provider value={playbackSessionValue}>
                <RoomSessionContext.Provider value={roomSessionValue}>
                  {children}
                </RoomSessionContext.Provider>
              </PlaybackSessionContext.Provider>
            </PlaybackActionsContext.Provider>
          </RoomActionsContext.Provider>
        </ControllerSessionActionsContext.Provider>
      </MachineRemoteContext.Provider>
    </RoomNavigationContext.Provider>
  );
}

const roomNotFoundError = 'ROOM_NOT_FOUND';

function getLocallyAuthorizedRoom(room: RoomV2, isAuthenticated: boolean) {
  if (!room.hasPassword) return room;

  return { ...room, isAdmin: isAuthenticated };
}

export function useControllerSessionActions() {
  const context = useContext(ControllerSessionActionsContext);

  if (!context) {
    throw new Error(
      'useControllerSessionActions must be used inside AppProvider',
    );
  }

  return context;
}

export function usePlaybackActions() {
  const context = useContext(PlaybackActionsContext);

  if (!context) {
    throw new Error('usePlaybackActions must be used inside AppProvider');
  }

  return context;
}

export function useRoomActions() {
  const context = useContext(RoomActionsContext);

  if (!context) {
    throw new Error('useRoomActions must be used inside AppProvider');
  }

  return context;
}

export function usePlaybackSession() {
  const context = useContext(PlaybackSessionContext);

  if (!context) {
    throw new Error('usePlaybackSession must be used inside AppProvider');
  }

  return context;
}

export function useRoomSession() {
  const context = useContext(RoomSessionContext);

  if (!context) {
    throw new Error('useRoomSession must be used inside AppProvider');
  }

  return context;
}

export function useRoomNavigation() {
  const context = useContext(RoomNavigationContext);

  if (!context) {
    throw new Error('useRoomNavigation must be used inside AppProvider');
  }

  return context;
}

export function useMachineRemoteSettings() {
  const context = useContext(MachineRemoteContext);

  if (!context) {
    throw new Error('useMachineRemoteSettings must be used inside AppProvider');
  }

  return context;
}
