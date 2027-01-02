import type { Providers, RoomV2 } from '@vibes/models';
import { classNames } from '@vibes/shared';
import { useRoomLibraryStore } from '@vibes/shared/room-library';
import type { SettingsTab } from '@vibes/ui/shared';
import {
  ArrowLeftIcon,
  CastIcon,
  ExplicitBadge,
  IconButton,
  IconLinkButton,
  LibraryIcon,
  roomTone,
  SettingsIcon,
  ShareIcon,
  Tooltip,
} from '@vibes/ui/web';
import { AnimatePresence, m as motion } from 'framer-motion';
import React, {
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
} from 'preact/compat';
import { RemoteControlButton } from '../../../components/remote/RemoteControlProvider';
import { useAppRootData } from '../../../root/clientRootData';
import { useRoomCommand } from '../hooks/useRoomCommand';
import { useRoomPanel } from '../hooks/useRoomPanel';

const LazyWebSettings = lazy(async () => {
  const module = await import('../../../components/settings/WebSettings');
  return { default: module.WebSettings };
});

const LazyRoomSettings = lazy(async () => {
  const module = await import('@vibes/ui/web/room/RoomSettings');
  return { default: module.RoomSettings };
});

const LazyRoomSharePanel = lazy(async () => {
  const module = await import('./RoomSharePanel');

  return {
    default: module.RoomSharePanel,
  };
});

interface DeferredHeaderLoadingProps {
  label: string;
}

function DeferredHeaderLoading({ label }: DeferredHeaderLoadingProps) {
  return (
    <div
      className="text-theme flex min-h-24 items-center justify-center gap-3"
      role="status"
    >
      <div className="border-theme border-t-primary h-5 w-5 animate-spin rounded-full border-2" />
      <span className="text-theme-muted text-xs">{label}</span>
    </div>
  );
}

interface RoomHeaderProps {
  displayRoom: RoomV2 | null;
  roomId: string;
  showShare: boolean;
  shareUrl: string;
  onShareRoom: () => void;
  onOpenPartyScreen: () => void;
  showCast: boolean;
  isCasting: boolean;
  castDeviceName?: string | null;
  showSettings: boolean;
  onToggleSettings: () => void;
  onCloseSettings: () => void;
  adminError: string | null;
  adminPassword: string;
  focusAdminLogin: boolean;
  onAdminPasswordChange: (value: string) => void;
  onJoinAdmin: () => void;
  isAuthenticating: boolean;
  providers: Providers;
}

export const RoomHeader = React.memo(
  ({
    displayRoom,
    roomId,
    showShare,
    shareUrl,
    onShareRoom,
    onOpenPartyScreen,
    showCast,
    isCasting,
    castDeviceName,
    showSettings,
    onToggleSettings,
    onCloseSettings,
    adminError,
    adminPassword,
    focusAdminLogin,
    onAdminPasswordChange,
    onJoinAdmin,
    isAuthenticating,
    providers,
  }: RoomHeaderProps) => {
    const settingsCommand = useRoomCommand(roomId);
    const { href, open, panel } = useRoomPanel();
    const headerRef = useRef<HTMLDivElement>(null);
    const shareButtonRef = useRef<HTMLAnchorElement>(null);
    const sharePanelRef = useRef<HTMLDivElement>(null);
    const settingsButtonRef = useRef<HTMLAnchorElement>(null);
    const settingsMenuRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
      if (panel !== 'share' && panel !== 'settings') return;
      const dismiss = (event: MouseEvent) => {
        const target = event.target;
        if (!(target instanceof Node)) return;
        if (target instanceof Element && target.closest('[role="dialog"]'))
          return;
        if (
          sharePanelRef.current?.contains(target) ||
          shareButtonRef.current?.contains(target) ||
          settingsMenuRef.current?.contains(target) ||
          settingsButtonRef.current?.contains(target)
        )
          return;
        open('');
      };
      // Subscribe after the opening click has bubbled through the document.
      const timer = window.setTimeout(
        () => document.addEventListener('click', dismiss),
        0,
      );
      return () => {
        window.clearTimeout(timer);
        document.removeEventListener('click', dismiss);
      };
    }, [open, panel]);

    const rootData = useAppRootData();
    const castCapable = rootData?.castCapable === true;
    const isAdmin = Boolean(displayRoom?.hasPassword && displayRoom.isAdmin);
    const settingsTab: SettingsTab = 'room';
    const [mounted, setMounted] = useState(false);
    const libraryRooms = useRoomLibraryStore((state) => state.rooms);
    const toggleFavourite = useRoomLibraryStore(
      (state) => state.toggleFavourite,
    );

    useEffect(() => {
      setMounted(true);
    }, []);

    useEffect(() => {
      const header = headerRef.current;

      if (!header) return;

      const resizeObserver = new ResizeObserver(([entry]) => {
        const height =
          entry.borderBoxSize?.[0]?.blockSize ?? header.offsetHeight;
        document.documentElement.style.setProperty(
          '--room-header-height',
          `${height}px`,
        );
      });
      resizeObserver.observe(header, { box: 'border-box' });

      return () => {
        resizeObserver.disconnect();
        document.documentElement.style.removeProperty('--room-header-height');
      };
    }, []);

    const roomType = displayRoom?.roomType ?? 'MUSIC';
    const isFavourite =
      mounted &&
      libraryRooms.some((entry) => entry.id === roomId && entry.favourite);

    return (
      <>
        <header
          ref={headerRef}
          data-room-player-header
          className="border-theme sticky top-0 z-20 w-full shrink-0 border-b bg-[color-mix(in_srgb,var(--theme-bg)_88%,transparent)] backdrop-blur-md"
        >
          <div className="mx-auto flex h-14 w-full max-w-7xl items-center justify-between gap-2 px-3 sm:px-5">
            <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-2.5">
              <IconLinkButton
                className="group shrink-0"
                to="/"
                state={{ fromRoom: true }}
                prefetch="intent"
                prefetchData
                variant="ghost"
                aria-label="Leave room"
                title="Leave room"
              >
                <ArrowLeftIcon className="h-5 w-5 transition-transform duration-150 group-hover:-translate-x-0.5" />
              </IconLinkButton>

              <div className="flex min-w-0 items-center gap-2">
                <h1
                  className="text-theme min-w-0 truncate font-sans text-sm font-semibold tracking-normal normal-case sm:text-base"
                  title={displayRoom?.name}
                >
                  {displayRoom?.name || 'Loading...'}
                </h1>
                <span
                  className={classNames(
                    'inline-flex shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium',
                    roomTone(roomType),
                  )}
                >
                  {roomType === 'WATCH' ? 'Watch' : 'Music'}
                </span>
                {displayRoom && (
                  <Tooltip
                    className="inline-flex"
                    content={
                      isFavourite
                        ? 'Remove from favourites'
                        : 'Add to favourites'
                    }
                    side="bottom"
                  >
                    <IconButton
                      aria-label={
                        isFavourite
                          ? 'Remove from favourites'
                          : 'Add to favourites'
                      }
                      aria-pressed={isFavourite}
                      variant="ghost"
                      className={classNames(
                        'size-8',
                        isFavourite
                          ? 'text-pink-700 hover:text-pink-600 dark:text-primary-light dark:hover:text-primary'
                          : 'text-theme-muted hover:text-theme',
                      )}
                      onClick={() =>
                        toggleFavourite({
                          id: displayRoom.id,
                          name: displayRoom.name,
                          roomType: displayRoom.roomType,
                        })
                      }
                    >
                      <LibraryIcon
                        name={isFavourite ? 'favouriteFilled' : 'favourite'}
                        className="size-4"
                      />
                    </IconButton>
                  </Tooltip>
                )}
                {displayRoom?.flagged && <ExplicitBadge />}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <div className="relative hidden sm:block">
                <Tooltip
                  className="inline-flex"
                  content="Share Room"
                  side="bottom"
                >
                  <IconLinkButton
                    ref={shareButtonRef}
                    to={href(showShare ? '' : 'share')}
                    replace
                    preventScrollReset
                    prefetch="intent"
                    prefetchData
                    variant={showShare ? 'tertiary-active' : 'ghost'}
                    aria-expanded={showShare}
                    aria-label="Share Room"
                  >
                    <ShareIcon className="h-5 w-5" />
                  </IconLinkButton>
                </Tooltip>

                <AnimatePresence initial={false}>
                  {showShare && (
                    <motion.div
                      key="share-panel"
                      ref={sharePanelRef}
                      initial={{
                        opacity: 0,
                        scale: 0.96,
                        y: -4,
                      }}
                      animate={{
                        opacity: 1,
                        scale: 1,
                        y: 0,
                      }}
                      exit={{
                        opacity: 0,
                        scale: 0.96,
                        y: -4,
                      }}
                      transition={{
                        duration: 0.15,
                        ease: 'easeOut',
                      }}
                      className="panel-strong absolute right-0 z-50 mt-2.5 w-96 origin-top-right rounded-2xl p-4 shadow-2xl"
                    >
                      <Suspense
                        fallback={
                          <DeferredHeaderLoading label="Loading sharing..." />
                        }
                      >
                        <LazyRoomSharePanel
                          url={shareUrl}
                          roomId={roomId || ''}
                          roomType={roomType}
                          onShare={onShareRoom}
                          onOpenPartyScreen={onOpenPartyScreen}
                        />
                      </Suspense>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div className="hidden sm:block">
                <RemoteControlButton variant="ghost" />
              </div>

              {(showCast || castCapable) && (
                <div
                  className={classNames('sm:hidden', !showCast && 'invisible')}
                  {...(!showCast && { inert: true, 'aria-hidden': true })}
                >
                  <Tooltip
                    className="inline-flex"
                    content={
                      isCasting && castDeviceName
                        ? `Casting to ${castDeviceName}`
                        : 'Cast'
                    }
                    side="bottom"
                  >
                    <IconLinkButton
                      to={href('cast')}
                      replace
                      preventScrollReset
                      prefetch="intent"
                      prefetchData
                      variant={isCasting ? 'tertiary-active' : 'ghost'}
                      aria-label={
                        isCasting && castDeviceName
                          ? `Casting to ${castDeviceName}`
                          : 'Cast'
                      }
                    >
                      <CastIcon
                        className="h-5 w-5 transition-colors"
                        showDot={isCasting}
                      />
                    </IconLinkButton>
                  </Tooltip>
                </div>
              )}

              <div className="relative" ref={settingsMenuRef}>
                <Tooltip
                  className="inline-flex"
                  content="Settings"
                  side="bottom"
                >
                  <IconLinkButton
                    ref={settingsButtonRef}
                    to={href(showSettings ? '' : 'settings')}
                    replace
                    preventScrollReset
                    prefetch="intent"
                    prefetchData
                    onClick={onToggleSettings}
                    variant={showSettings ? 'tertiary-active' : 'ghost'}
                    aria-expanded={showSettings}
                    aria-label="Room Settings"
                  >
                    <SettingsIcon className="h-5 w-5" />
                  </IconLinkButton>
                </Tooltip>
              </div>
            </div>
          </div>
        </header>

        {showSettings && (
          <Suspense
            fallback={
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs">
                <div className="border-theme bg-theme-surface rounded-2xl border px-6 py-4 shadow-2xl">
                  <DeferredHeaderLoading label="Loading settings..." />
                </div>
              </div>
            }
          >
            <LazyWebSettings
              tab={settingsTab}
              room={
                displayRoom
                  ? {
                      id: displayRoom.id,
                      name: displayRoom.name,
                      roomType: displayRoom.roomType,
                    }
                  : null
              }
              onClose={onCloseSettings}
            >
              {displayRoom && (
                <LazyRoomSettings
                  command={settingsCommand}
                  room={displayRoom}
                  isAdmin={isAdmin}
                  providers={providers}
                  adminError={adminError}
                  adminPassword={adminPassword}
                  focusAdminLogin={focusAdminLogin}
                  isAuthenticating={isAuthenticating}
                  onAdminPasswordChange={onAdminPasswordChange}
                  onJoinAdmin={onJoinAdmin}
                />
              )}
            </LazyWebSettings>
          </Suspense>
        )}
      </>
    );
  },
);
