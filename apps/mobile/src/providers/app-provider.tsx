import type {
  PlaybackStateV2,
  PlaylistItem,
  Providers,
  RemotePairingV2,
  RemoteStatusV2,
  RoomMembers,
  RoomV2,
} from '@vibes/models';
import {
  createContext,
  type PropsWithChildren,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useToast } from '@/components/toast';
import type {
  ControllerRemoteSession,
  ControllerSessionActions,
} from '@/hooks/use-controller-session';
import { useMachineRemote } from '@/hooks/use-machine-remote';
import {
  type RoomActions,
  useMobileRoomSession,
} from '@/hooks/use-mobile-room-session';
import { useProviders } from '@/hooks/use-providers';
import { useStoredPreference } from '@/hooks/use-stored-preference';
import { playerPreferenceStorageKey } from '@/lib/storage-keys';
import { useStartupPreferences } from '@/providers/startup-preferences';

interface PlaybackActions {
  observeLocalPlaybackPosition: (positionMs: number) => void;
  resetLocalPlayback: () => Promise<void>;
  setLocalPlaying: (isPlaying: boolean, positionMs?: number) => void;
  setLocalPlaybackAligned: (isAligned: boolean) => void;
  setLocalPlaybackPosition: (positionMs: number) => void;
  setPlayerEnabled: (enabled: boolean) => Promise<void>;
}

interface PlaybackSessionState {
  authoritativePlayback: PlaybackStateV2 | null;
  hasLocalPlaybackChanges: boolean;
  hasLocalPlaybackPositionDrift: boolean;
  playback: PlaybackStateV2 | null;
  playbackResetVersion: number;
  playerEnabled: boolean;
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
  const { showToast } = useToast();
  const [error, setError] = useState('');
  const [
    {
      room,
      roomId,
      playlistItems,
      loading,
      members,
      controllerRemote,
      playback: playbackState,
    },
    { roomActions, controllerActions, playbackActions },
  ] = useMobileRoomSession(setError);
  const providers = useProviders();
  const { player } = useStartupPreferences();
  const [
    { value: playerEnabled, warning: playerPreferenceWarning },
    setPlayerEnabled,
  ] = useStoredPreference(
    playerPreferenceStorageKey,
    player,
    'Player preference changed for this session, but could not be saved.',
  );
  const {
    authoritativePlayback,
    hasLocalPlaybackChanges,
    hasLocalPlaybackPositionDrift,
    playback,
    playbackRef,
    playbackResetVersion,
  } = playbackState;
  const {
    observeLocalPlaybackPosition,
    resetLocalPlayback,
    setLocalPlaybackAligned,
    setLocalPlaybackPosition,
    setLocalPlaying,
  } = playbackActions;
  useEffect(() => {
    showToast(error);
  }, [error, showToast]);

  useEffect(() => {
    if (playerPreferenceWarning) showToast(playerPreferenceWarning);
  }, [playerPreferenceWarning, showToast]);

  const [
    { machinePairing, machineRemote },
    { disableMachineRemote, enableMachineRemote },
  ] = useMachineRemote({
    onRoomChange: roomActions.joinRoom,
    playbackRef,
    roomId,
    roomMode: room?.mode,
    setError,
    setLocalPlaying,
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
  const playbackSessionValue = useMemo<PlaybackSessionState>(
    () => ({
      authoritativePlayback,
      hasLocalPlaybackChanges,
      hasLocalPlaybackPositionDrift,
      playback,
      playbackResetVersion,
      playerEnabled,
    }),
    [
      authoritativePlayback,
      hasLocalPlaybackChanges,
      hasLocalPlaybackPositionDrift,
      playback,
      playbackResetVersion,
      playerEnabled,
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
          <RoomActionsContext.Provider value={roomActions}>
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
