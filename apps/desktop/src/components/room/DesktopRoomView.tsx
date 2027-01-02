import { preloadPlaylistCommands } from '@vibes/api';
import type { RoomSessionData } from '@vibes/models';
import { classNames, safeWrapAsync } from '@vibes/shared';
import { getCastManager, useCastStore } from '@vibes/shared/cast';
import { PersistentPlayerFrame } from '@vibes/ui/web';
import {
  RoomConnections,
  DeferredRoomGenerationProgress as RoomGenerationProgress,
  RoomPlayer,
  RoomQueue,
} from '@vibes/ui/web/room';
import { lazy, Suspense, useEffect, useRef } from 'preact/compat';
import { useDesktopRoomMenus } from '../../hooks/useDesktopRoomMenus';
import { useRoomCommand } from '../../hooks/useRoomCommand';
import { useRoomView } from '../../hooks/useRoomView';
import { useWindowLocation } from '../../hooks/useWindowLocation';
import { useDesktopUiStore } from '../../stores/desktopUiStore';
import { useRoomPreviewStore } from '../../stores/roomPreviewStore';
import { desktopBridge, desktopShortcut } from '../../utils/desktopBridge';
import { readSettingsTab } from '../../utils/desktopSettings';
import { navigate } from '../../utils/navigation';
import { DesktopQueueList } from '../DesktopQueueList';
import { DesktopTransportBar } from '../DesktopTransportBar';
import { FloatingPlayerBar } from '../FloatingPlayerBar';
import { DesktopInspectorToggles } from './DesktopInspectorToggles';
import { DesktopLauncher } from './DesktopLauncher';
import { DesktopPlaybackCommands } from './DesktopPlaybackCommands';
import { DesktopRoomPage } from './DesktopRoomPage';

// Keep native window controls in the desktop entry, outside the web player bundle.
const desktopControls = {
  Commands: DesktopPlaybackCommands,
  TransportBar: DesktopTransportBar,
  FloatingBar: FloatingPlayerBar,
  InspectorToggles: DesktopInspectorToggles,
  Launcher: DesktopLauncher,
};

const DesktopSettings = lazy(async () => ({
  default: (await import('../DesktopSettings')).DesktopSettings,
}));

const LazyPartyScreenJoinCard = lazy(async () => {
  const module = await import('@vibes/ui/web/components/PartyScreenJoinCard');

  return {
    default: module.PartyScreenJoinCard,
  };
});

const LazyDeviceSelector = lazy(async () => {
  const [{ DeviceSelector }, castManager] = await Promise.all([
    import('@vibes/ui/web/components/DeviceSelector'),
    getCastManager(),
  ]);
  function CastDialog({
    isOpen,
    onClose,
  }: {
    isOpen: boolean;
    onClose: () => void;
  }) {
    return (
      <DeviceSelector
        castManager={castManager}
        isOpen={isOpen}
        onClose={onClose}
      />
    );
  }
  return { default: CastDialog };
});

const LazyAddModal = lazy(async () => {
  const [module] = await Promise.all([
    import('./DesktopAddPage'),
    preloadPlaylistCommands(),
  ]);
  return { default: module.DesktopAddPage };
});

const LazyRoomSettings = lazy(async () => {
  const module = await import('@vibes/ui/web/room/RoomSettings');
  return { default: module.RoomSettings };
});

interface DesktopRoomViewProps {
  session: RoomSessionData;
  refresh: () => void;
  minimized: boolean;

  /** Floating player window: only the player and its controls. */
  floating: boolean;
  onClose: () => void;
  onPopOut?: () => void;
}

/**
 * Add, Share and Settings float above the room without moving its player.
 */
export function DesktopRoomView({
  session,
  refresh,
  minimized,
  floating,
  onClose,
  onPopOut,
}: DesktopRoomViewProps) {
  const view = useRoomView(session, minimized, refresh);
  const queueSearchNonce = useDesktopUiStore((state) => state.queueSearchNonce);
  const previewing = useRoomPreviewStore((state) => state.room !== null);
  const location = useWindowLocation();
  const playbackCommand = useRoomCommand(session.room.id);
  const failureCommand = useRoomCommand(session.room.id);
  const tokenCommand = useRoomCommand(session.room.id);
  const voteCommand = useRoomCommand(session.room.id);
  const removeCommand = useRoomCommand(session.room.id);
  const chatCommand = useRoomCommand(session.room.id);
  const moderationCommand = useRoomCommand(session.room.id);
  const settingsCommand = useRoomCommand(session.room.id);
  const inspectorOpen = useDesktopUiStore((state) => state.inspectorOpen);
  const {
    id,
    displayRoom,
    panelHref,
    isPartyScreen,
    isAddModalVisible,
    showSettings,
    showShare,
    showGenerationProgress,
    generationError,
  } = view;

  useDesktopRoomMenus({
    enabled: !minimized && !floating,
    room: displayRoom,
    isAdmin: view.isAdmin,
    shareUrl: view.shareUrl,
    open: view.openPanel,
    onOpenAdminLogin: view.handleOpenAdminLogin,
    onOpenPartyScreen: view.handleOpenPartyScreen,
  });

  const cinema = isPartyScreen && !floating;
  const exitCinema = useRef(view.handleExitPartyScreen);
  exitCinema.current = view.handleExitPartyScreen;
  useEffect(() => {
    if (!cinema) return;
    void safeWrapAsync(desktopBridge()?.cinema(true) ?? Promise.resolve());
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      if (
        event.target instanceof HTMLElement &&
        event.target.closest('input, textarea, [contenteditable="true"]')
      ) {
        return;
      }
      event.preventDefault();
      exitCinema.current();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      void safeWrapAsync(desktopBridge()?.cinema(false) ?? Promise.resolve());
    };
  }, [cinema]);

  const shareModalOpen = !minimized && !isPartyScreen && showShare;
  const addModalOpen = !minimized && !isPartyScreen && isAddModalVisible;
  const settingsModalOpen = !minimized && !isPartyScreen && showSettings;
  const castModalOpen = !minimized && !isPartyScreen && view.showDeviceSelector;
  const showInspector = !minimized && (isPartyScreen || inspectorOpen);
  const source = session.playback?.currentPlaylistItem?.sourceType;
  const connections = source && (
    <RoomConnections
      providers={session.providers}
      sourceTypes={new Set([source])}
    />
  );
  const player = (
    <RoomPlayer
      previewing={previewing}
      playbackCommand={playbackCommand}
      failureCommand={failureCommand}
      tokenCommand={tokenCommand}
      desktopControls={desktopControls}
      floating={floating}
      {...(onPopOut && { onPopOut })}
      minimized={minimized}
      roomId={id}
      displayRoom={displayRoom}
      addPlaylistItemHref={panelHref('add')}
      castHref={panelHref('cast')}
      {...(view.isSSR &&
        session.playback && { initialPlayback: session.playback })}
      providers={session.providers}
    />
  );

  if (floating) {
    return (
      <section
        aria-label={`${displayRoom.name} player`}
        className="font-body flex h-dvh w-full min-w-0 flex-col overflow-hidden bg-black"
      >
        {connections}
        {player}
      </section>
    );
  }

  return (
    <PersistentPlayerFrame
      minimized={minimized}
      persistent
      roomName={displayRoom.name}
      roomHref={`/${encodeURIComponent(id)}`}
      onClose={() => {
        onClose();
        useCastStore.getState().cleanup();
      }}
    >
      {connections}
      <section
        role={minimized ? 'region' : 'main'}
        aria-label={`Room ${displayRoom.name}`}
        className={classNames(
          'relative flex w-full min-w-0 flex-col',
          !minimized && 'overflow-hidden',
          !minimized && (cinema ? 'h-dvh' : 'h-[calc(100dvh-3.25rem)]'),
          isPartyScreen && 'bg-theme',
        )}
      >
        {showGenerationProgress && <RoomGenerationProgress isFailed={false} />}
        {!showGenerationProgress && generationError && (
          <RoomGenerationProgress error={generationError} isFailed />
        )}
        {!showGenerationProgress && (
          <div
            className={classNames(
              minimized
                ? 'flex flex-col'
                : 'desktop-room-grid relative grid min-h-0 w-full flex-1 grid-rows-[minmax(0,1fr)_4.5rem]',
              !minimized &&
                (showInspector
                  ? 'desktop-room-grid-inspector grid-cols-[minmax(0,1fr)_22.5rem]'
                  : 'grid-cols-1'),
            )}
          >
            {player}
            {!minimized && showInspector && (
              <aside
                aria-label="Inspector"
                className="desktop-inspector border-theme bg-theme-surface col-start-2 row-start-1 flex h-full min-h-0 min-w-0 flex-col border-l"
              >
                <RoomQueue
                  chatCommand={chatCommand}
                  removeCommand={removeCommand}
                  voteCommand={voteCommand}
                  moderationCommand={moderationCommand}
                  key={id}
                  panels={view.panels}
                  queueSearchNonce={queueSearchNonce}
                  desktopControls={{
                    List: DesktopQueueList,
                    hideTitle: `Hide Inspector (${desktopShortcut('⌥⌘0')})`,
                    hide: () =>
                      useDesktopUiStore.getState().setInspectorOpen(false),
                    add: () => view.openPanel('add'),
                  }}
                  chatOpen={view.chatOpen}
                  roomId={id}
                  isSSR={view.isSSR}
                  addPlaylistItemHref={panelHref('add')}
                  isAdmin={view.isAdmin}
                  initialPlayback={session.playback}
                  initialPlaylistItems={session.playlistItems}
                  isGenerating={view.isGenerating}
                  roomType={displayRoom.roomType}
                  {...view.queuePreviewProps}
                />
                {isPartyScreen && (
                  <Suspense fallback={<div className="h-80 shrink-0" />}>
                    <LazyPartyScreenJoinCard
                      stacked
                      onExit={view.handleExitPartyScreen}
                      roomName={displayRoom.name}
                      roomType={displayRoom.roomType}
                      url={view.shareUrl}
                    />
                  </Suspense>
                )}
              </aside>
            )}
          </div>
        )}
      </section>
      {shareModalOpen && (
        <DesktopRoomPage
          roomId={id}
          displayRoom={displayRoom}
          shareUrl={view.shareUrl}
          onOpenPartyScreen={view.handleOpenPartyScreen}
          onClose={view.handleCloseSettings}
        />
      )}
      {addModalOpen && (
        <Suspense fallback={null}>
          <LazyAddModal
            room={displayRoom}
            providers={session.providers}
            onClose={view.handleCloseSettings}
            onOpenAdminLogin={view.handleOpenAdminLogin}
            onOpenRoomSettings={() => view.openPanel('settings')}
            generationCount={displayRoom.generationCount}
            roomGenerationMaxDailyCount={
              displayRoom.roomGenerationMaxDailyCount
            }
            roomGenerationMaxExistingPlaylistItems={
              displayRoom.roomGenerationMaxExistingPlaylistItems
            }
            hasGenerationPermission={!displayRoom.hasPassword || view.isAdmin}
            isGenerating={view.isGenerating}
            onGenerationStarted={view.handleGenerationStarted}
          />
        </Suspense>
      )}
      {castModalOpen && (
        <Suspense fallback={null}>
          <LazyDeviceSelector isOpen onClose={view.handleCloseCast} />
        </Suspense>
      )}
      {settingsModalOpen && (
        <Suspense fallback={null}>
          <DesktopSettings
            tab={readSettingsTab(location.search, 'room')}
            room={displayRoom}
            onClose={view.handleCloseSettings}
            onSelect={(nextTab) =>
              navigate(`${location.pathname}?tab=${nextTab}`, {
                replace: true,
              })
            }
          >
            <Suspense
              fallback={
                <div
                  role="status"
                  className="text-theme-muted flex min-h-32 items-center justify-center gap-2 text-xs"
                >
                  <span className="border-theme border-t-primary size-4 animate-spin rounded-full border-2" />
                  Loading room settings…
                </div>
              }
            >
              <LazyRoomSettings
                command={settingsCommand}
                room={displayRoom}
                isAdmin={view.isAdmin}
                providers={session.providers}
                adminError={view.adminError}
                adminPassword={view.adminPassword}
                focusAdminLogin={view.focusAdminLogin}
                isAuthenticating={view.isAuthenticating}
                onAdminPasswordChange={view.setAdminPassword}
                onJoinAdmin={view.handleJoinAdmin}
              />
            </Suspense>
          </DesktopSettings>
        </Suspense>
      )}
    </PersistentPlayerFrame>
  );
}
