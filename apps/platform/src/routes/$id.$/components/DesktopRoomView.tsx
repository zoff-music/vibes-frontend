import { useNavigate, useURLLocation } from '@kasperrt/smolter/preact';
import { classNames, safeWrapAsync } from '@vibes/shared';
import { PersistentPlayerFrame } from '@vibes/ui/web';
import { lazy, Suspense, useEffect, useRef } from 'preact/compat';
import { DesktopQueueList } from '../../../components/desktop/DesktopQueueList';
import { DesktopTransportBar } from '../../../components/desktop/DesktopTransportBar';
import { FloatingPlayerBar } from '../../../components/desktop/FloatingPlayerBar';
import { useCastStore } from '../../../stores/castStore';
import { useDesktopUiStore } from '../../../stores/desktopUiStore';
import { desktopBridge } from '../../../utils/desktopBridge';
import { readSettingsTab } from '../../../utils/desktopSettings';
import { DeferredRoomGenerationProgress as RoomGenerationProgress } from '../components/DeferredRoomGenerationProgress';
import { RoomConnections } from '../components/RoomConnections';
import { RoomPlayer } from '../components/RoomPlayer';
import { RoomQueue } from '../components/RoomQueue';
import { useDesktopRoomMenus } from '../hooks/useDesktopRoomMenus';
import { useRoomView } from '../hooks/useRoomView';
import type { RoomLoaderData } from '../loader';
import { DesktopInspectorToggles } from './DesktopInspectorToggles';
import { DesktopLauncher } from './DesktopLauncher';
import { DesktopRoomPage } from './DesktopRoomPage';

// Keep native window controls in the desktop entry, outside the web player bundle.
const desktopControls = {
  TransportBar: DesktopTransportBar,
  FloatingBar: FloatingPlayerBar,
  InspectorToggles: DesktopInspectorToggles,
  Launcher: DesktopLauncher,
};

const DesktopSettings = lazy(async () => ({
  default: (await import('../../../components/desktop/DesktopSettings'))
    .DesktopSettings,
}));

const LazyPartyScreenJoinCard = lazy(async () => {
  const module = await import('../components/PartyScreenJoinCard');

  return {
    default: module.PartyScreenJoinCard,
  };
});

const LazyDeviceSelector = lazy(async () => {
  const module = await import('../../../components/cast/DeviceSelector');

  return { default: module.DeviceSelector };
});

const LazyAddModal = lazy(async () => {
  const [module] = await Promise.all([
    import('./DesktopAddPage'),
    import('../utils/actions/playlist/clientAction'),
  ]);
  return { default: module.DesktopAddPage };
});

const LazyRoomSettings = lazy(async () => {
  const module = await import(
    '../../../components/desktop/DesktopRoomSettings'
  );
  return { default: module.DesktopRoomSettings };
});

interface DesktopRoomViewProps {
  loaderData: RoomLoaderData;
  minimized: boolean;
  persistent: boolean;
  /** Floating player window: only the player and its controls. */
  floating: boolean;
  onClose: () => void;
  onPopOut?: () => void;
}

/**
 * Desktop room: stage, inspector and transport in one grid. Add, Share and
 * Room Settings replace the stage while the player docks as a PiP card.
 */
export function DesktopRoomView({
  loaderData: initialData,
  minimized,
  persistent,
  floating,
  onClose,
  onPopOut,
}: DesktopRoomViewProps) {
  const view = useRoomView(initialData, minimized);
  const location = useURLLocation();
  const navigate = useNavigate();
  const inspectorOpen = useDesktopUiStore((state) => state.inspectorOpen);
  const {
    loaderData,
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
  const source = loaderData.playback?.currentPlaylistItem?.sourceType;
  const connections = source && (
    <RoomConnections
      providers={loaderData.providers}
      sourceTypes={new Set([source])}
    />
  );
  const player = (
    <RoomPlayer
      desktopControls={desktopControls}
      floating={floating}
      {...(onPopOut && { onPopOut })}
      minimized={minimized}
      roomId={id}
      displayRoom={displayRoom}
      addPlaylistItemHref={panelHref('add')}
      castHref={panelHref('cast')}
      {...(view.isSSR &&
        loaderData.playback && { initialPlayback: loaderData.playback })}
      providers={loaderData.providers}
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
      persistent={persistent}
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
                  key={id}
                  desktopList={DesktopQueueList}
                  chatOpen={view.chatOpen}
                  roomId={id}
                  isSSR={view.isSSR}
                  addPlaylistItemHref={panelHref('add')}
                  isAdmin={view.isAdmin}
                  initialPlayback={loaderData.playback}
                  initialPlaylistItems={loaderData.playlistItems}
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
            providers={loaderData.providers}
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
              void navigate(`${location.pathname}?tab=${nextTab}`, {
                replace: true,
                preventScrollReset: true,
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
                room={displayRoom}
                isAdmin={view.isAdmin}
                providers={loaderData.providers}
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
