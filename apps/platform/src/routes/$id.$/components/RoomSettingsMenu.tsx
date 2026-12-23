import {
  isSourceType,
  type Providers,
  type RoomSettingsV2,
  type RoomUpdateV2,
  type RoomV2,
  type SourceType,
} from '@vibes/models';
import { classNames } from '@vibes/shared';
import {
  Button,
  fieldControlClassName,
  LinkButton,
  ProviderMark,
  RemoteIcon,
  ScrollButton,
  SegmentedToggle,
  SettingsIcon,
  ShareIcon,
} from '@vibes/ui/web';
import { m as motion } from 'framer-motion';
import {
  type MouseEvent,
  type RefObject,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'preact/compat';
import { useAdminLoginFocus } from '../../../hooks/useAdminLoginFocus';
import { useRoomPanel } from '../hooks/useRoomPanel';

interface RoomSettingsMenuProps {
  adminError: string | null;
  showSettings: boolean;
  onClose: () => void;
  onShareRoom: () => void;
  room: RoomV2 | null;
  displayRoom: RoomV2 | null;
  isAdmin: boolean;
  updateRoomSettings: (settings: RoomSettingsV2) => void;
  updateRoom: (data: RoomUpdateV2) => void;
  adminPassword: string;
  focusAdminLogin: boolean;
  onAdminPasswordChange: (value: string) => void;
  onJoinAdmin: () => void;
  isAuthenticating: boolean;
  settingsMenuRef?: RefObject<HTMLDivElement | null>;
  providers: Providers;
}

export const RoomSettingsMenu = ({
  adminError,
  showSettings,
  onClose,
  onShareRoom,
  room,
  displayRoom,
  isAdmin,
  updateRoomSettings,
  updateRoom,
  adminPassword,
  focusAdminLogin,
  onAdminPasswordChange,
  onJoinAdmin,
  isAuthenticating,
  settingsMenuRef,
  providers,
}: RoomSettingsMenuProps) => {
  const passwordLabel = displayRoom?.hasPassword
    ? 'Admin password'
    : 'New admin password';
  const canSubmitPassword = !isAuthenticating && Boolean(adminPassword);
  const adminPasswordRef = useAdminLoginFocus(focusAdminLogin);
  const [wobblePassword, setWobblePassword] = useState(false);
  const [canScrollDown, setCanScrollDown] = useState(false);
  const { href } = useRoomPanel();
  const adminSectionRef = useRef<HTMLDivElement>(null);
  const scrollPanelRef = useRef<HTMLDivElement>(null);
  const canChangePublicRoom = Boolean(
    room?.hasPassword && isAdmin && !room.flagged,
  );
  const watch = (room ?? displayRoom)?.roomType === 'WATCH';

  let publicRoomDescription = 'Let anyone find this room in Browse';

  if (room?.flagged) {
    publicRoomDescription =
      "This list has been marked for profanity and won't be possible to mark public";
  } else if (!room?.hasPassword) {
    publicRoomDescription = 'Add a password before making this room public';
  } else if (!isAdmin) {
    publicRoomDescription = 'Admin access is required to change visibility';
  }

  const handleSourceToggle = (event: MouseEvent<HTMLButtonElement>) => {
    if (!room) {
      return;
    }

    const source = event.currentTarget.value;

    if (!isSourceType(source)) {
      return;
    }

    const isEnabled = room.settings.enabledSources.includes(source);
    const enabledSources = isEnabled
      ? room.settings.enabledSources.filter(
          (enabledSource) => enabledSource !== source,
        )
      : [...room.settings.enabledSources, source];
    updateRoomSettings({
      ...room.settings,
      enabledSources,
    });
  };

  const handlePublicRoomChange = (checked: boolean) => {
    if (!room) {
      return;
    }

    updateRoomSettings({
      ...room.settings,
      public: checked,
    });
  };

  const handleShareRoom = () => {
    onClose();
    onShareRoom();
  };

  const updateScrollCue = useCallback(() => {
    const panel = scrollPanelRef.current;

    if (!panel) return;

    const remainingScroll =
      panel.scrollHeight - panel.scrollTop - panel.clientHeight;
    setCanScrollDown(remainingScroll > 8);
  }, []);

  useEffect(() => {
    if (wobblePassword) {
      const timer = setTimeout(() => setWobblePassword(false), 500);

      return () => clearTimeout(timer);
    }
  }, [wobblePassword]);

  // Auto-disable "Only Admin Add" if password input is cleared (only for rooms without password)
  useEffect(() => {
    if (
      !room?.hasPassword &&
      !adminPassword &&
      room?.settings.onlyAdminAddPlaylistItems
    ) {
      updateRoomSettings({
        ...room.settings,
        onlyAdminAddPlaylistItems: false,
      });
    }
  }, [adminPassword, room, updateRoomSettings]);

  useEffect(() => {
    if (!showSettings) return;

    const scrollPosition = window.scrollY;
    const previousOverflow = document.body.style.overflow;
    const previousPosition = document.body.style.position;
    const previousTop = document.body.style.top;
    const previousWidth = document.body.style.width;

    document.body.style.overflow = 'hidden';
    document.body.style.position = 'fixed';
    document.body.style.top = `-${scrollPosition}px`;
    document.body.style.width = '100%';

    return () => {
      document.body.style.overflow = previousOverflow;
      document.body.style.position = previousPosition;
      document.body.style.top = previousTop;
      document.body.style.width = previousWidth;
      window.scrollTo(0, scrollPosition);
    };
  }, [showSettings]);

  useEffect(() => {
    if (!showSettings) return;

    const panel = scrollPanelRef.current;

    if (!panel) return;

    const animationFrame = requestAnimationFrame(updateScrollCue);
    const resizeObserver = new ResizeObserver(updateScrollCue);
    resizeObserver.observe(panel);

    if (panel.firstElementChild) {
      resizeObserver.observe(panel.firstElementChild);
    }

    const visualViewport = window.visualViewport;
    const handleViewportResize = () => {
      const activeElement = document.activeElement;

      if (
        activeElement instanceof HTMLElement &&
        panel.contains(activeElement)
      ) {
        activeElement.scrollIntoView({
          block: 'center',
        });
      }

      updateScrollCue();
    };
    visualViewport?.addEventListener('resize', handleViewportResize);

    return () => {
      cancelAnimationFrame(animationFrame);
      resizeObserver.disconnect();
      visualViewport?.removeEventListener('resize', handleViewportResize);
    };
  }, [showSettings, updateScrollCue]);

  if (!showSettings) {
    return null;
  }

  return (
    <div className="fixed top-(--room-header-height) right-0 bottom-0 left-0 z-40 sm:contents">
      <button
        type="button"
        className="absolute inset-0 h-full w-full rounded-none border-0 bg-transparent p-0 sm:hidden"
        onClick={onClose}
        aria-label="Close settings"
      />
      <motion.div
        ref={settingsMenuRef}
        initial={{ opacity: 0, scale: 0.96, y: -8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: -8 }}
        transition={{ type: 'spring', stiffness: 440, damping: 34 }}
        className="border-theme bg-theme-surface text-theme sm:max-h-settings-max fixed top-(--room-header-height) right-0 left-0 z-10 h-[calc(100dvh-var(--room-header-height))] w-full origin-top-right overflow-hidden border-t shadow-2xl sm:absolute sm:top-full sm:right-0 sm:left-auto sm:mt-3 sm:h-auto sm:w-80 sm:rounded-3xl sm:border lg:w-96"
      >
        <div
          ref={scrollPanelRef}
          onScroll={updateScrollCue}
          className="sm:max-h-settings-max h-full overflow-y-scroll overscroll-contain p-5"
        >
          <div className="flex flex-col gap-4">
            <div className="hidden sm:block">
              <LinkButton
                className="w-full gap-2"
                to={href('settings/device')}
                replace
                preventScrollReset
                prefetch="intent"
                prefetchData
                variant="tertiary"
              >
                <SettingsIcon className="h-4 w-4" />
                Device
              </LinkButton>
            </div>
            <div className="flex flex-col gap-3 sm:hidden">
              <div className="grid grid-cols-2 gap-2">
                <LinkButton
                  to={href('settings/device')}
                  replace
                  preventScrollReset
                  prefetch="intent"
                  prefetchData
                  variant="tertiary"
                  className="w-full gap-2"
                >
                  <SettingsIcon className="h-4 w-4" />
                  Device
                </LinkButton>
                <Button
                  onClick={handleShareRoom}
                  variant="tertiary"
                  className="w-full gap-2"
                >
                  <ShareIcon className="h-4 w-4" />
                  Share room
                </Button>
                <LinkButton
                  to={href('remote')}
                  replace
                  preventScrollReset
                  prefetch="intent"
                  prefetchData
                  variant="tertiary"
                  className="col-span-2 w-full gap-2"
                >
                  <RemoteIcon className="h-4 w-4" />
                  Remote control
                </LinkButton>
              </div>
            </div>

            <h4 className="border-theme font-pixel text-2xs text-theme-muted tracking-label border-b pb-2">
              Room Control
            </h4>

            {room?.mode === 'host' && (
              <div className="border-secondary/30 bg-secondary/10 rounded-lg border p-3">
                <div className="flex items-center gap-2">
                  <div className="bg-secondary h-2 w-2 rounded-full"></div>
                  <span className="font-pixel text-secondary text-sm">
                    Host Mode Active
                  </span>
                </div>
                <p className="text-theme-muted mt-1 text-xs">
                  In host mode, the host and room admins control skipping.
                  Admins Only Skip restricts it to room admins.
                </p>
              </div>
            )}

            <div className="group flex items-center justify-between">
              <SegmentedToggle
                label="Admins Only Skip"
                description={
                  watch
                    ? 'Only room admins can skip videos'
                    : 'Only room admins can skip songs'
                }
                disabled={room?.hasPassword && !isAdmin}
                checked={!(room?.settings.skipAllowed ?? true)}
                onChange={(checked) =>
                  room &&
                  updateRoomSettings({
                    ...room.settings,
                    skipAllowed: !checked,
                  })
                }
                variant="plain-full"
              />
            </div>

            <div className="group flex items-center justify-between">
              <SegmentedToggle
                label="Democratic Skip"
                description={
                  room?.mode === 'host'
                    ? 'Host decides skipping'
                    : 'Require votes'
                }
                disabled={
                  (room?.hasPassword && !isAdmin) || room?.mode === 'host'
                }
                checked={room?.settings.democraticSkip ?? false}
                onChange={(checked) =>
                  room &&
                  updateRoomSettings({
                    ...room.settings,
                    democraticSkip: checked,
                  })
                }
                variant="plain-full"
              />
            </div>

            <div className="group flex items-center justify-between">
              <SegmentedToggle
                label="Allow Duplicates"
                description={
                  watch
                    ? 'Same video multiple times'
                    : 'Same song multiple times'
                }
                disabled={room?.hasPassword && !isAdmin}
                checked={room?.settings.allowDuplicates ?? false}
                onChange={(checked) =>
                  room &&
                  updateRoomSettings({
                    ...room.settings,
                    allowDuplicates: checked,
                  })
                }
                variant="plain-full"
              />
            </div>

            <div className="group flex items-center justify-between">
              <SegmentedToggle
                label="Remove Played"
                description="Removed after play"
                disabled={room?.hasPassword && !isAdmin}
                checked={room?.settings.removeOnPlay ?? false}
                onChange={(checked) =>
                  room &&
                  updateRoomSettings({
                    ...room.settings,
                    removeOnPlay: checked,
                  })
                }
                variant="plain-full"
              />
            </div>

            <div className="group flex items-center justify-between">
              <SegmentedToggle
                label="Admins Only Add"
                description={
                  watch ? 'Only admins add videos' : 'Only admins add songs'
                }
                disabled={room?.hasPassword && !isAdmin}
                checked={room?.settings.onlyAdminAddPlaylistItems ?? false}
                onChange={(checked) => {
                  if (room && checked && !room.hasPassword && !adminPassword) {
                    setWobblePassword(true);
                    adminSectionRef.current?.scrollIntoView({
                      behavior: 'smooth',
                      block: 'center',
                    });

                    return;
                  }

                  room &&
                    updateRoomSettings({
                      ...room.settings,
                      onlyAdminAddPlaylistItems: checked,
                    });
                }}
                variant="plain-full"
              />
            </div>

            <div className="group flex items-center justify-between">
              <SegmentedToggle
                label="Playlist Import"
                description="Allow adding playlists from links"
                disabled={room?.hasPassword && !isAdmin}
                checked={room?.settings.playlistImport ?? true}
                onChange={(checked) =>
                  room &&
                  updateRoomSettings({
                    ...room.settings,
                    playlistImport: checked,
                  })
                }
                variant="plain-full"
              />
            </div>

            <div className="group flex items-center justify-between">
              <SegmentedToggle
                label="Public"
                description={publicRoomDescription}
                disabled={!canChangePublicRoom}
                checked={room?.settings.public ?? false}
                onChange={handlePublicRoomChange}
                variant="plain-full"
              />
            </div>

            <div className="border-theme border-t pt-4">
              <h5 className="font-pixel text-2xs text-theme-muted tracking-label mb-3">
                Sources
              </h5>
              <div
                className={classNames(
                  'grid gap-2',
                  providers.length === 1 && 'grid-cols-1',
                  providers.length === 2 && 'grid-cols-1 sm:grid-cols-2',
                  providers.length >= 3 && 'grid-cols-3',
                )}
              >
                {providerOptions
                  .filter(({ id }) => providers.includes(id))
                  .map(({ id, label, variant }) => {
                    const isEnabled =
                      room?.settings.enabledSources.includes(id) ?? true;

                    return (
                      <Button
                        key={id}
                        value={id}
                        size="none"
                        disabled={room?.hasPassword && !isAdmin}
                        onClick={handleSourceToggle}
                        variant={isEnabled ? variant : 'tertiary'}
                        aria-pressed={isEnabled}
                        className={classNames(
                          'h-14 w-full min-w-0 px-2 py-0 disabled:opacity-100',
                          isEnabled && 'ring-1 ring-secondary/40',
                        )}
                        title={`${isEnabled ? 'Disable' : 'Enable'} ${label}`}
                      >
                        <ProviderMark provider={id} />
                      </Button>
                    );
                  })}
              </div>
            </div>

            <div className="border-theme border-t pt-4">
              <h5 className="font-pixel text-2xs text-theme-muted tracking-label mb-3">
                Room Mode
              </h5>

              <div className="flex flex-col gap-2">
                <Button
                  disabled={room?.hasPassword && !isAdmin}
                  onClick={() => room && updateRoom({ mode: 'server' })}
                  shape="rounded"
                  className="min-h-22 w-full flex-col items-start gap-1 px-4 py-3 text-left"
                  variant={room?.mode === 'server' ? 'cyan' : 'tertiary'}
                  aria-pressed={room?.mode === 'server'}
                >
                  <div className="w-full text-left leading-snug text-current">
                    Server Mode
                  </div>
                  <div className="font-pixel text-caption w-full text-left leading-relaxed tracking-normal text-current opacity-75">
                    {watch
                      ? 'Keep videos playing together, automatically.'
                      : 'Auto-play music 24/7. Perfect for radio stations.'}
                  </div>
                </Button>

                <Button
                  disabled={room?.hasPassword && !isAdmin}
                  onClick={() => room && updateRoom({ mode: 'host' })}
                  shape="rounded"
                  className="min-h-22 w-full flex-col items-start gap-1 px-4 py-3 text-left"
                  variant={room?.mode === 'host' ? 'magenta' : 'tertiary'}
                  aria-pressed={room?.mode === 'host'}
                >
                  <div className="w-full text-left leading-snug text-current">
                    Host Mode
                  </div>
                  <div className="font-pixel text-caption w-full text-left leading-relaxed tracking-normal text-current opacity-75">
                    Host controls playback. Great for parties.
                  </div>
                </Button>
              </div>
            </div>

            {!isAdmin && (
              <div
                ref={adminSectionRef}
                className={classNames(
                  'group mt-2 flex flex-col gap-2 border-theme border-t pt-4 text-theme transition-all duration-300',
                  wobblePassword && 'rounded-xl border-red-500',
                )}
              >
                <span
                  className={classNames(
                    'font-pixel text-sm transition-colors',
                    wobblePassword && 'animate-bounce text-red-500',
                  )}
                >
                  {wobblePassword ? 'Password required!' : 'Admin Access'}
                </span>
                <form
                  className="flex items-center gap-2"
                  onSubmit={(event) => {
                    event.preventDefault();
                    if (canSubmitPassword) onJoinAdmin();
                  }}
                >
                  <input
                    type="password"
                    aria-label={passwordLabel}
                    aria-invalid={wobblePassword || Boolean(adminError)}
                    autoComplete={
                      displayRoom?.hasPassword
                        ? 'current-password'
                        : 'new-password'
                    }
                    enterKeyHint="go"
                    ref={adminPasswordRef}
                    value={adminPassword}
                    onInput={(e) =>
                      onAdminPasswordChange(e.currentTarget.value)
                    }
                    placeholder={passwordLabel}
                    className={classNames(
                      fieldControlClassName({ variant: 'inset' }),
                      'flex-1',
                    )}
                  />
                  <Button
                    type="submit"
                    disabled={!canSubmitPassword}
                    variant="primary"
                    size="field"
                  >
                    {isAuthenticating ? 'Checking…' : 'Go'}
                  </Button>
                </form>
                {adminError && (
                  <p
                    aria-live="polite"
                    className="border-error/30 bg-error/10 text-error rounded-xl border px-3 py-2 text-sm"
                    role="alert"
                  >
                    {adminError}
                  </p>
                )}
              </div>
            )}

            {isAdmin && (
              <div className="group border-theme mt-2 border-t pt-4 text-center">
                <span className="text-secondary text-sm">
                  ✓ You are an Admin
                </span>
              </div>
            )}

            <p className="text-2xs text-theme-muted pt-2 text-center italic">
              Settings sync enabled
            </p>
          </div>
        </div>

        {canScrollDown && (
          <div className="from-theme-surface via-theme-surface/95 pointer-events-none absolute right-0 bottom-0 left-0 z-20 flex justify-center bg-gradient-to-t pt-12 pb-4">
            <div className="motion-safe:animate-bounce">
              <ScrollButton
                direction="bottom"
                onClick={() => {
                  const panel = scrollPanelRef.current;
                  if (!panel) return;
                  panel.scrollTo({
                    top: panel.scrollHeight,
                    behavior: window.matchMedia(
                      '(prefers-reduced-motion: reduce)',
                    ).matches
                      ? 'instant'
                      : 'smooth',
                  });
                }}
              />
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
};

interface ProviderOption {
  id: SourceType;
  label: string;
  variant: 'green' | 'orange' | 'tertiary-active';
}

const providerOptions: ProviderOption[] = [
  { id: 'youtube', label: 'YouTube', variant: 'tertiary-active' },
  { id: 'soundcloud', label: 'SoundCloud', variant: 'tertiary-active' },
];
