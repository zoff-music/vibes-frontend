import {
  Link,
  NavLink,
  useNavigation,
  useURLLocation,
} from '@kasperrt/smolter/preact';
import {
  IconButton,
  IconLinkButton,
  SettingsIcon,
  SiteHeader as SharedSiteHeader,
  SiteBrand,
  siteBrandLinkClassName,
  siteNavigationClassName,
  Tooltip,
} from '@vibes/ui/web';
import { lazy, Suspense, useRef } from 'preact/compat';
import { useDeviceSettings } from '../../hooks/useDeviceSettings';
import { homeSettingsTab } from '../../utils/homePanel';
import {
  isRemoteDeviceSettings,
  isRemotePath,
} from '../../utils/platformPaths';
import { routePrefetch } from '../../utils/routePrefetch';
import { followSiteLink } from '../../utils/siteNavigation';

const LazyProfileSettingsModal = lazy(async () => {
  const module = await import('../profile/ProfileSettingsModal');

  return { default: module.ProfileSettingsModal };
});

export function SiteHeader() {
  // Leaving a room puts the home link under the pointer. Don't prefetch
  // the page we just opened when the browser fires pointerenter again.
  const { pathname } = useURLLocation();
  const remote = isRemotePath(pathname);
  const navigation = useNavigation();
  const destination = navigation.location?.pathname;
  const changingPage =
    navigation.state === 'loading' &&
    destination &&
    destination !== pathname &&
    !homeSettingsTab(destination) &&
    !isRemoteDeviceSettings(destination);
  const {
    isOpen: showSettings,
    setOpen: setShowSettings,
    settingsHref,
  } = useDeviceSettings();
  const settingsLoaded = useRef(showSettings);
  if (showSettings) settingsLoaded.current = true;

  return (
    <>
      <SharedSiteHeader
        brand={
          <Link
            to="/"
            aria-label="Zoff home — ゾフ Shared rooms"
            prefetch="intent"
            prefetchData={!remote && pathname !== '/'}
            onClick={followSiteLink}
            className={siteBrandLinkClassName}
          >
            <SiteBrand />
          </Link>
        }
        navigation={
          <>
            {changingPage && (
              <span
                role="status"
                className="route-progress from-primary to-secondary pointer-events-none absolute inset-x-0 bottom-0 h-0.5 origin-left bg-linear-to-r"
              >
                <span className="sr-only">Opening page…</span>
              </span>
            )}
            <NavLink
              prefetch="intent"
              to="/rooms/explore"
              prefetchData={!remote && pathname !== '/rooms/explore'}
              onClick={followSiteLink}
              className={siteNavigationClassName}
            >
              Rooms
            </NavLink>
            <NavLink
              prefetch={remote ? 'intent' : routePrefetch()}
              onClick={followSiteLink}
              to="/discovery/apps"
              className={siteNavigationClassName}
            >
              Apps
            </NavLink>
            <Link
              to="/remotes/join"
              prefetch="intent"
              onClick={followSiteLink}
              {...(remote && { 'aria-current': 'page' })}
              className={siteNavigationClassName}
            >
              Remote
            </Link>
            <span
              aria-hidden="true"
              className="bg-theme-border mx-1 hidden h-4 w-px sm:inline-block"
            />
            <Tooltip
              align="end"
              className="inline-flex"
              content="Settings"
              side="bottom"
            >
              {settingsHref && (
                <IconLinkButton
                  aria-label="Open settings"
                  to={settingsHref}
                  replace
                  preventScrollReset
                  prefetch="intent"
                  prefetchData
                  className="size-10 border-transparent!"
                  variant="ghost"
                >
                  <SettingsIcon className="h-5 w-5" />
                </IconLinkButton>
              )}
              {!settingsHref && (
                <IconButton
                  aria-label="Open settings"
                  onClick={() => setShowSettings(true)}
                  className="size-10 border-transparent!"
                  variant="ghost"
                >
                  <SettingsIcon className="h-5 w-5" />
                </IconButton>
              )}
            </Tooltip>
          </>
        }
      />
      {settingsLoaded.current && (
        <Suspense
          fallback={
            <p role="status" className="sr-only">
              Loading settings...
            </p>
          }
        >
          <LazyProfileSettingsModal
            isOpen={showSettings}
            onClose={() => setShowSettings(false)}
          />
        </Suspense>
      )}
    </>
  );
}
