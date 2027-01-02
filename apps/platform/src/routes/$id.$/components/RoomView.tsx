import type { RoomSessionData } from '@vibes/models';
import { classNames, usePlaybackStore, useQueueStore } from '@vibes/shared';
import { getCastManager, useCastStore } from '@vibes/shared/cast';
import { useRoomLibraryStore } from '@vibes/shared/room-library';
import { getRoomLabels } from '@vibes/ui/shared';
import {
  LinkButton,
  PersistentPlayerFrame,
  PlusIcon,
  SparklesIcon,
  useArtworkPalette,
} from '@vibes/ui/web';
import {
  RoomConnections,
  DeferredRoomGenerationProgress as RoomGenerationProgress,
  RoomPlayer,
  RoomQueue,
} from '@vibes/ui/web/room';
import { AnimatePresence } from 'framer-motion';
import { lazy, Suspense, useEffect, useState } from 'preact/compat';
import { DeferredModalLoading } from '../components/DeferredModalLoading';
import { RoomHeader } from '../components/RoomHeader';
import { useRoomCommand } from '../hooks/useRoomCommand';
import { useRoomView } from '../hooks/useRoomView';
import { loadAddToQueueModal } from '../utils/preloadQueueModal';
import { RoomOverlayPanels } from './RoomOverlayPanels';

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

const LazyAddToQueueModal = lazy(loadAddToQueueModal);

interface RoomViewProps {
  loaderData: RoomSessionData;
  minimized: boolean;
  persistent: boolean;
  onClose: () => void;
}

export function RoomView({
  loaderData,
  minimized,
  persistent,
  onClose,
}: RoomViewProps) {
  const {
    panels,
    panelHref,
    id,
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
    handleShareRoom,
    handleJoinAdmin,
  } = useRoomView(loaderData, minimized);

  const playbackCommand = useRoomCommand(loaderData.room.id);
  const failureCommand = useRoomCommand(loaderData.room.id);
  const tokenCommand = useRoomCommand(loaderData.room.id);
  const voteCommand = useRoomCommand(loaderData.room.id);
  const removeCommand = useRoomCommand(loaderData.room.id);
  const chatCommand = useRoomCommand(loaderData.room.id);
  const moderationCommand = useRoomCommand(loaderData.room.id);
  const currentItemId = usePlaybackStore(
    (state) => state.currentPlaylistItem?.id,
  );
  const noUpcomingItems = useQueueStore((state) =>
    state.playlistItems.every((item) => item.id === currentItemId),
  );
  const queueEmpty = isSSR
    ? (loaderData.queuedPlaylistItemCount ??
        loaderData.playlistItems.length) === 0
    : noUpcomingItems;
  const fillAvailableHeight = chatOpen || peopleOpen || queueEmpty;
  const { add: addLabel, items: generationItemsLabel } = getRoomLabels(
    displayRoom.roomType,
  );

  const [queueSearchNonce, setQueueSearchNonce] = useState(0);

  useEffect(() => {
    if (!displayRoom?.id) return;
    useRoomLibraryStore.getState().remember(
      {
        id: displayRoom.id,
        name: displayRoom.name,
        roomType: displayRoom.roomType,
      },
      isAdmin,
    );
  }, [displayRoom?.id, displayRoom?.name, displayRoom?.roomType, isAdmin]);

  useArtworkPalette();

  useEffect(() => {
    if (minimized) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        (event.metaKey || event.ctrlKey) &&
        !event.altKey &&
        !event.shiftKey &&
        event.key.toLowerCase() === 'f'
      ) {
        event.preventDefault();
        setQueueSearchNonce((nonce) => nonce + 1);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [minimized]);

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
      <RoomConnections
        providers={loaderData.providers}
        sourceTypes={
          new Set(
            [
              loaderData.playback?.currentPlaylistItem,
              ...loaderData.playlistItems,
            ].flatMap((item) => (item ? [item.sourceType] : [])),
          )
        }
      />
      <div
        className={classNames(
          'room-entry relative min-h-dvh w-full min-w-0 overflow-x-hidden lg:h-dvh lg:min-h-0 lg:overflow-y-auto',
          !minimized && '[view-transition-name:page-content]',
          isPartyScreen && 'bg-theme',
          minimized && '!min-h-0 !h-auto !overflow-visible',
        )}
      >
        <section
          role={minimized ? 'region' : 'main'}
          aria-label={`Room ${displayRoom.name}`}
          className={classNames(
            'relative z-10 flex min-h-dvh w-full min-w-0 flex-col overflow-x-hidden lg:h-dvh lg:min-h-104 lg:overflow-hidden',
            fillAvailableHeight && !isPartyScreen && 'h-dvh',
            minimized && '!min-h-0 !h-auto',
          )}
        >
          {!isPartyScreen && !minimized && (
            <RoomHeader
              adminError={adminError}
              key="room-header"
              displayRoom={displayRoom}
              roomId={id}
              showShare={showShare}
              shareUrl={shareUrl}
              onShareRoom={handleShareRoom}
              onOpenPartyScreen={handleOpenPartyScreen}
              showCast={isCastInitialized}
              isCasting={isCasting}
              castDeviceName={castDeviceName}
              showSettings={showSettings}
              focusAdminLogin={focusAdminLogin}
              onToggleSettings={handleToggleSettings}
              onCloseSettings={handleCloseSettings}
              adminPassword={adminPassword}
              onAdminPasswordChange={setAdminPassword}
              onJoinAdmin={handleJoinAdmin}
              isAuthenticating={isAuthenticating}
              providers={loaderData.providers}
            />
          )}

          <div
            key="room-content"
            data-room-content
            className="min-h-0 min-w-0 flex-1 overflow-visible lg:overflow-hidden"
          >
            {showGenerationProgress && (
              <RoomGenerationProgress isFailed={false} />
            )}
            {!showGenerationProgress && (
              <>
                {generationError && (
                  <RoomGenerationProgress error={generationError} isFailed />
                )}
                <div
                  className={classNames(
                    'mx-auto w-full min-w-0 items-start gap-6 px-3 sm:px-5 lg:grid lg:h-full lg:min-h-0 lg:grid-cols-5 lg:grid-rows-[minmax(0,1fr)]',
                    !isPartyScreen && 'max-w-7xl pt-4 pb-8 lg:py-5',
                    fillAvailableHeight &&
                      !isPartyScreen &&
                      'max-lg:flex max-lg:h-full max-lg:flex-col max-lg:items-stretch max-lg:gap-0',
                    isPartyScreen && 'max-w-none py-4 lg:p-6',
                    minimized && '!block !p-0',
                  )}
                >
                  <RoomPlayer
                    playbackCommand={playbackCommand}
                    failureCommand={failureCommand}
                    tokenCommand={tokenCommand}
                    minimized={minimized}
                    roomId={id}
                    displayRoom={displayRoom}
                    addPlaylistItemHref={panelHref('add')}
                    castHref={panelHref('cast')}
                    initialPlayback={loaderData.playback}
                    providers={loaderData.providers}
                    {...playerPreloadProps}
                  />

                  {!isPartyScreen && !minimized && (
                    <div
                      className={classNames(
                        'min-h-0 min-w-0 lg:col-span-2 lg:h-full',
                        fillAvailableHeight &&
                          'flex min-h-80 flex-1 flex-col lg:min-h-0',
                      )}
                    >
                      <RoomQueue
                        panels={panels}
                        queueSearchNonce={queueSearchNonce}
                        chatCommand={chatCommand}
                        removeCommand={removeCommand}
                        voteCommand={voteCommand}
                        moderationCommand={moderationCommand}
                        key={id}
                        chatOpen={chatOpen}
                        roomId={id}
                        isSSR={isSSR}
                        addPlaylistItemHref={panelHref('add')}
                        isAdmin={isAdmin}
                        initialPlayback={loaderData.playback}
                        initialPlaylistItems={loaderData.playlistItems}
                        isGenerating={isGenerating}
                        roomType={displayRoom.roomType}
                        {...queuePreviewProps}
                      />
                    </div>
                  )}
                  {isPartyScreen && (
                    <div className="min-h-0 min-w-0 lg:col-span-2 lg:flex lg:h-full lg:flex-col">
                      <div className="min-h-0 lg:flex-1 lg:overflow-hidden">
                        <RoomQueue
                          panels={panels}
                          queueSearchNonce={queueSearchNonce}
                          chatCommand={chatCommand}
                          removeCommand={removeCommand}
                          voteCommand={voteCommand}
                          moderationCommand={moderationCommand}
                          key={id}
                          chatOpen={chatOpen}
                          roomId={id}
                          isSSR={isSSR}
                          addPlaylistItemHref={panelHref('add')}
                          isAdmin={isAdmin}
                          initialPlayback={loaderData.playback}
                          initialPlaylistItems={loaderData.playlistItems}
                          isGenerating={isGenerating}
                          roomType={displayRoom.roomType}
                          {...queuePreviewProps}
                        />
                      </div>
                      <Suspense
                        fallback={<div className="mt-5 h-52 shrink-0" />}
                      >
                        <LazyPartyScreenJoinCard
                          onExit={handleExitPartyScreen}
                          roomName={displayRoom.name}
                          roomType={displayRoom.roomType}
                          url={shareUrl}
                        />
                      </Suspense>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </section>
      </div>
      {!minimized && <RoomOverlayPanels roomId={id} url={shareUrl} />}
      <AnimatePresence>
        {showDeviceSelector && (
          <Suspense
            key="cast-modal"
            fallback={<DeferredModalLoading label="Loading cast devices..." />}
          >
            <LazyDeviceSelector
              isOpen={showDeviceSelector}
              onClose={handleCloseCast}
            />
          </Suspense>
        )}
        {isAddModalVisible && (
          <Suspense
            key="add-modal"
            fallback={<DeferredModalLoading label="Loading song search..." />}
          >
            <LazyAddToQueueModal
              room={displayRoom}
              providers={loaderData.providers}
              isVisible={isAddModalVisible}
              onClose={handleCloseAddPlaylistItem}
              onOpenAdminLogin={handleOpenAdminLogin}
              generationCount={displayRoom.generationCount}
              roomGenerationMaxDailyCount={
                displayRoom.roomGenerationMaxDailyCount
              }
              roomGenerationMaxExistingPlaylistItems={
                displayRoom.roomGenerationMaxExistingPlaylistItems
              }
              hasGenerationPermission={!displayRoom.hasPassword || isAdmin}
              isGenerating={isGenerating}
              onGenerationStarted={handleGenerationStarted}
            />
          </Suspense>
        )}
      </AnimatePresence>
      {!minimized &&
        !isAddModalVisible &&
        !chatOpen &&
        !showSettings &&
        !showDeviceSelector && (
          <div className="sm:hidden">
            <LinkButton
              aria-label={
                isGenerating
                  ? `${addLabel}, generating ${generationItemsLabel}`
                  : addLabel
              }
              className="shadow-primary-popover fixed right-5 bottom-5 z-40 h-14 w-14 p-0"
              to={panelHref('add')}
              replace
              preventScrollReset
              prefetch="intent"
              prefetchData
              shape="pill"
              size="none"
              title={addLabel}
              variant="primary"
            >
              <PlusIcon className="h-6 w-6" />
              {isGenerating && (
                <span
                  aria-hidden="true"
                  className="border-theme bg-theme dark:text-secondary absolute -top-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full border text-cyan-700 shadow-sm"
                >
                  <SparklesIcon className="h-3.5 w-3.5 motion-safe:animate-pulse" />
                </span>
              )}
            </LinkButton>
          </div>
        )}
    </PersistentPlayerFrame>
  );
}
