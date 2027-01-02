import {
  NavLink,
  useNavigate,
  useRootData,
  useURLLocation,
} from '@kasperrt/smolter/preact';
import {
  IconLinkButton,
  SettingsIcon,
  SiteBrand,
  SiteHeader,
  siteBrandLinkClassName,
  siteNavigationClassName,
  Tooltip,
} from '@vibes/ui/web';
import { lazy, Suspense } from 'preact/compat';
import type { RootLoaderData } from '../root/loader';
import {
  deviceSettingsHref,
  isDeviceSettingsOpen,
} from '../utils/deviceSettings';

const LazyDeviceSettings = lazy(async () => {
  const module = await import('./DeviceSettings');

  return { default: module.DeviceSettings };
});

export function AdminHeader() {
  const { admin: data } = useRootData<RootLoaderData>();
  const location = useURLLocation();
  const navigate = useNavigate();
  const url = new URL(
    typeof window === 'undefined' ? location.href : window.location.href,
  );
  const showSettings = isDeviceSettingsOpen(url);

  return (
    <>
      <SiteHeader
        brand={
          <a
            href="/"
            aria-label="Zoff home — ゾフ Shared rooms"
            className={siteBrandLinkClassName}
          >
            <SiteBrand />
          </a>
        }
        navigationLabel="Admin navigation"
        navigation={
          data?.session.authorized && (
            <>
              <NavLink
                to="/admin/overview"
                end
                prefetch="intent"
                className={siteNavigationClassName}
              >
                Overview
              </NavLink>
              <NavLink
                to="/admin/analytics"
                prefetch="intent"
                className={siteNavigationClassName}
              >
                Analytics
              </NavLink>
              <NavLink
                to="/admin/rooms"
                prefetch="intent"
                className={siteNavigationClassName}
              >
                Rooms
              </NavLink>
              <NavLink
                to="/admin/users"
                prefetch="intent"
                className={siteNavigationClassName}
              >
                Users
              </NavLink>
              <NavLink
                to="/admin/logs"
                prefetch="intent"
                className={siteNavigationClassName}
              >
                Logs
              </NavLink>
              <NavLink
                to="/admin/reactions"
                prefetch="intent"
                className={siteNavigationClassName}
              >
                Reactions
              </NavLink>
            </>
          )
        }
        actions={
          <>
            {data?.session.authorized && (
              <span
                aria-hidden="true"
                className="bg-theme-border mx-1 hidden h-4 w-px sm:inline-block"
              />
            )}
            <Tooltip
              align="end"
              className="inline-flex"
              content="Settings"
              side="bottom"
            >
              <IconLinkButton
                aria-label="Open settings"
                to={deviceSettingsHref(url, true)}
                replace
                preventScrollReset
                className="size-10 border-transparent!"
                variant="ghost"
              >
                <SettingsIcon className="h-5 w-5" />
              </IconLinkButton>
            </Tooltip>
          </>
        }
      />
      {showSettings && (
        <Suspense
          fallback={
            <p role="status" className="sr-only">
              Loading settings...
            </p>
          }
        >
          <LazyDeviceSettings
            onClose={() =>
              void navigate(deviceSettingsHref(url, false), {
                replace: true,
                preventScrollReset: true,
              })
            }
          />
        </Suspense>
      )}
    </>
  );
}
