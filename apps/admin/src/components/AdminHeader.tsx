import { NavLink, useRootData } from '@kasperrt/smolter/preact';
import {
  IconButton,
  SettingsIcon,
  SiteBrand,
  SiteHeader,
  siteBrandLinkClassName,
  siteNavigationClassName,
  Tooltip,
} from '@vibes/ui/web';
import { lazy, Suspense, useState } from 'preact/compat';
import type { RootLoaderData } from '../root/loader';

const LazyDeviceSettings = lazy(async () => {
  const module = await import('./DeviceSettings');

  return { default: module.DeviceSettings };
});

export function AdminHeader() {
  const { admin: data } = useRootData<RootLoaderData>();
  const [showSettings, setShowSettings] = useState(false);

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
          <>
            {data?.session.authorized && (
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
            )}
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
              <IconButton
                aria-label="Open settings"
                onClick={() => setShowSettings(true)}
                className="size-8 border-transparent!"
                variant="ghost"
              >
                <SettingsIcon className="h-4 w-4" />
              </IconButton>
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
          <LazyDeviceSettings onClose={() => setShowSettings(false)} />
        </Suspense>
      )}
    </>
  );
}
