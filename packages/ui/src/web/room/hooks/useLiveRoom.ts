import { useRoomEventsV3 } from '@vibes/api';
import type {
  PlaylistItemIdUpdate,
  PlaylistItemPositionUpdate,
  RoomGenerationUpdate,
  RoomHostUpdate,
  RoomSessionData,
} from '@vibes/models';
import {
  type PlaylistItem,
  showToast,
  synchronizeServerClock,
  usePlaybackStore,
  useQueueStore,
  useRoomStore,
} from '@vibes/shared';
import { useCastStore } from '@vibes/shared/cast';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
} from 'preact/compat';
import { createRoomShareUrl } from '../../../shared/roomShare';
import { GENERATION_REFRESH_DELAY_MS } from '../../constants/generation';
import { useRememberRoom } from '../../hooks/useRememberRoom';
import type { RoomPanels } from '../../hooks/useRoomPanels';
import type { RoomCommand } from '../commands';

interface LiveRoomOptions {
  session: RoomSessionData;
  minimized: boolean;
  panels: RoomPanels;
  adminCommand: RoomCommand;
  refresh: () => void;
  setMachineRoomId: (id: string) => void;
  isPartyScreen: boolean;
  setPartyScreen: (open: boolean) => void;
}

export function useLiveRoom({
  session,
  minimized,
  panels,
  adminCommand,
  refresh: revalidate,
  setMachineRoomId,
  isPartyScreen,
  setPartyScreen,
}: LiveRoomOptions) {
  useRememberRoom(
    session.room.id,
    session.room.name,
    minimized,
    session.room.roomType,
  );
  const { panel, open, href, chatOpen, peopleOpen } = panels;
  const id = session.room.id;
  const room = useRoomStore((state) => state.room);
  const setRoom = useRoomStore((state) => state.setRoom);
  const setHost = useRoomStore((state) => state.setHost);
  const setSession = useRoomStore((state) => state.setSession);
  const setUsersCount = useRoomStore((state) => state.setUsersCount);
  const setMembers = useRoomStore((state) => state.setMembers);
  const usersCount = useRoomStore((state) => state.usersCount);
  const shortQueue = useQueueStore((state) => state.playlistItems.length <= 2);
  const setPlaylistItems = useQueueStore((state) => state.setPlaylistItems);
  const positionPlaylistItem = useQueueStore(
    (state) => state.positionPlaylistItem,
  );
  const removePlaylistItem = useQueueStore((state) => state.removePlaylistItem);
  const addPlaylistItem = useQueueStore((state) => state.addPlaylistItem);
  const setPlaybackState = usePlaybackStore((state) => state.setPlaybackState);
  const currentPlaylistItem = usePlaybackStore(
    (state) => state.currentPlaylistItem,
  );
  const initializeCast = useCastStore((state) => state.initialize);
  const isCastSupported = useCastStore((state) => state.isSupported);
  const isCastInitialized = useCastStore((state) => state.isInitialized);
  const isCasting = useCastStore((state) => state.isConnected);
  const castDeviceName = useCastStore(
    (state) => state.currentSession?.deviceName ?? null,
  );
  const [isSSR, setIsSSR] = useState(true);
  const [queueSnapshotRoomId, setQueueSnapshotRoomId] = useState<string | null>(
    null,
  );
  const queuePreviewProps =
    (isSSR || queueSnapshotRoomId !== id) &&
    session.queuedPlaylistItemCount !== undefined
      ? {
          initialQueuedPlaylistItemCount: session.queuedPlaylistItemCount,
        }
      : {};
  const playerPreloadProps =
    isSSR || queueSnapshotRoomId !== id
      ? {
          initialPreloadPlaylistItems: session.playlistItems,
        }
      : {};
  const isAddModalVisible = panel === 'add';
  const showShare = panel === 'share' || panel === 'share/embed';
  const showSettings = panel === 'settings' || panel === 'settings/device';
  const [focusAdminLogin, setFocusAdminLogin] = useState(false);
  const showDeviceSelector = panel === 'cast';
  const [adminPassword, setAdminPassword] = useState('');
  const [isGenerating, setIsGenerating] = useState(session.room.isGenerating);
  const [isGenerationProgressVisible, setIsGenerationProgressVisible] =
    useState(session.room.isGenerating && session.playlistItems.length === 0);
  const [generationError, setGenerationError] = useState<string | undefined>(
    session.room.generationError,
  );
  const displayRoom = useMemo(
    () => (!isSSR && room?.id === session.room.id ? room : session.room),
    [isSSR, session.room, room],
  );
  const isAdmin = Boolean(displayRoom.hasPassword && displayRoom.isAdmin);
  const shareUrl = useMemo(
    () =>
      createRoomShareUrl(session.pageUrl, id, currentPlaylistItem, usersCount),
    [currentPlaylistItem, id, session.pageUrl, usersCount],
  );
  const isAuthenticating = adminCommand.pending;
  const adminError =
    adminCommand.data?.intent === 'joinRoom'
      ? (adminCommand.data.error ?? null)
      : null;
  const showGenerationProgress =
    isGenerating && isGenerationProgressVisible && shortQueue;

  useLayoutEffect(() => {
    setMachineRoomId(session.room.id);

    return () => {
      setMachineRoomId('');
      usePlaybackStore.getState().clearPlaybackState();
      useRoomStore.getState().reset();
      useQueueStore.getState().setPlaylistItems([]);
    };
  }, [session.room.id, setMachineRoomId]);

  useEffect(() => {
    if (!isCastSupported || isCastInitialized) return;

    void initializeCast();
  }, [initializeCast, isCastInitialized, isCastSupported]);

  const handleGenerationUpdate = useCallback((update: RoomGenerationUpdate) => {
    if (update.status === 'generating') {
      setIsGenerating(true);

      return;
    }

    setIsGenerating(false);
    setIsGenerationProgressVisible(false);

    if (update.status === 'failed') {
      setGenerationError(
        update.error ?? 'Could not finish generating this playlist.',
      );
    }
  }, []);
  const sseCallbacks = useMemo(
    () => ({
      onConnected: synchronizeServerClock,
      onGenerationUpdate: handleGenerationUpdate,
      onHostUpdate: ({ userId, message }: RoomHostUpdate) => {
        const currentRoom = useRoomStore.getState().room;

        if (currentRoom?.hostId === userId) return;

        setHost(userId);
        showToast(
          userId && userId === currentRoom?.userId
            ? 'Host left, you are the new host.'
            : message,
          'info',
        );
      },
      onPlaybackUpdate: (playback: RoomSessionData['playback']) => {
        if (!playback) return;

        setPlaybackState(playback, useRoomStore.getState().room?.mode);
      },
      onReconnect: revalidate,
      onRoomUpdate: setRoom,
      onPlaylistItemAdded: (playlistItem: PlaylistItem) => {
        addPlaylistItem(playlistItem);
        showToast(`"${playlistItem.title}" added to queue`, 'success');
      },
      onPlaylistItemRemoved: ({ id: playlistItemId }: PlaylistItemIdUpdate) =>
        removePlaylistItem(playlistItemId),
      onPlaylistItemUpdated: ({
        playlistItem,
        position,
      }: PlaylistItemPositionUpdate) => {
        const isNewPlaylistItem = !useQueueStore
          .getState()
          .playlistItems.some((item) => item.id === playlistItem.id);
        positionPlaylistItem(playlistItem, position);

        if (isNewPlaylistItem) {
          showToast(`"${playlistItem.title}" added to queue`, 'success');
        }
      },
      onPlaylistItemsUpdate: (items: PlaylistItem[]) => {
        setPlaylistItems(items);
        setQueueSnapshotRoomId(id);
      },
      onUsersUpdate: setUsersCount,
      onMembersUpdate: setMembers,
    }),
    [
      addPlaylistItem,
      handleGenerationUpdate,
      id,
      positionPlaylistItem,
      revalidate,
      removePlaylistItem,
      setHost,
      setPlaybackState,
      setRoom,
      setPlaylistItems,
      setUsersCount,
      setMembers,
    ],
  );

  useRoomEventsV3(isSSR ? undefined : id, sseCallbacks);

  const handleCloseAddPlaylistItem = useCallback(() => open(''), [open]);
  const handleCloseCast = useCallback(() => open(''), [open]);
  const handleOpenPartyScreen = useCallback(
    () => setPartyScreen(true),
    [setPartyScreen],
  );
  const handleExitPartyScreen = useCallback(
    () => setPartyScreen(false),
    [setPartyScreen],
  );
  const handleToggleSettings = useCallback(() => {
    setFocusAdminLogin(false);
  }, []);
  const handleOpenAdminLogin = useCallback(() => {
    setFocusAdminLogin(true);
    open('settings');
  }, [open]);
  const handleCloseSettings = useCallback(() => open(''), [open]);
  const handleGenerationStarted = useCallback(() => {
    setGenerationError(undefined);
    setIsGenerating(true);
    setIsGenerationProgressVisible(false);
    if (showSettings) open('');

    if (displayRoom) {
      setRoom({
        ...displayRoom,
        generationCount: displayRoom.generationCount + 1,
      });
    }
  }, [displayRoom, setRoom, showSettings, open]);
  const handleJoinAdmin = useCallback(() => {
    if (!adminPassword) return;

    adminCommand.run({
      intent: 'joinRoom',
      password: adminPassword,
    });
  }, [adminCommand, adminPassword]);
  useLayoutEffect(() => {
    setIsSSR(false);
    setRoom(session.room);
    setPlaylistItems(session.playlistItems);
    setIsGenerating(session.room.isGenerating);
    setGenerationError(session.room.generationError);
    setIsGenerationProgressVisible(
      session.room.isGenerating && session.playlistItems.length === 0,
    );

    if (session.playback) {
      setPlaybackState(session.playback, session.room.mode);
    }
  }, [session, setPlaybackState, setRoom, setPlaylistItems]);

  useEffect(() => {
    if (!isGenerating) {
      return;
    }

    const timeout = window.setTimeout(() => {
      void revalidate();
    }, GENERATION_REFRESH_DELAY_MS);

    return () => window.clearTimeout(timeout);
  }, [isGenerating, revalidate]);

  useEffect(() => {
    if (adminCommand.pending || !adminCommand.data) return;

    if (adminCommand.data.intent !== 'joinRoom') return;

    if (adminCommand.data.error || !adminCommand.data.session) {
      return;
    }

    const session = adminCommand.data.session;
    if (session.room.id !== id) return;
    setSession(
      session.sessionId || session.userId,
      session.isAdmin,
      session.nickname ?? undefined,
    );
    setRoom(session.room);
    setAdminPassword('');
    showToast(
      displayRoom.hasPassword
        ? 'Logged in as admin!'
        : 'Password set and admin granted!',
      'success',
    );
  }, [
    adminCommand.data,
    adminCommand.pending,
    id,
    displayRoom.hasPassword,
    setRoom,
    setSession,
  ]);

  return {
    panels,
    panelHref: href,
    openPanel: open,
    id,
    currentPlaylistItem,
    usersCount,
    isAdmin,
    isCastInitialized,
    isCasting,
    castDeviceName,
    isSSR,
    queuePreviewProps,
    playerPreloadProps,
    isAddModalVisible,
    showShare,
    showSettings,
    focusAdminLogin,
    showDeviceSelector,
    adminPassword,
    setAdminPassword,
    isGenerating,
    generationError,
    displayRoom,
    shareUrl,
    isAuthenticating,
    adminError,
    showGenerationProgress,
    isPartyScreen,
    chatOpen,
    peopleOpen,
    handleCloseAddPlaylistItem,
    handleCloseCast,
    handleOpenPartyScreen,
    handleExitPartyScreen,
    handleToggleSettings,
    handleOpenAdminLogin,
    handleCloseSettings,
    handleGenerationStarted,
    handleJoinAdmin,
  };
}
