import { Outlet, useRootData } from '@kasperrt/smolter/preact';
import { useThemeStore } from '@vibes/shared/themeStore';
import {
  IconLinkButton,
  SettingsIcon,
  SiteBrand,
  SiteFooter,
  SiteHeader,
  SiteLayout,
  siteBrandLinkClassName,
  siteNavigationClassName,
  ToastViewport,
  Tooltip,
} from '@vibes/ui/web';
import type { ReactNode } from 'preact/compat';
import { lazy, Suspense, useEffect, useRef } from 'preact/compat';
import { useRemoteDeviceSettings } from '../hooks/useRemoteDeviceSettings';
import { CompactLayout } from './CompactLayout';
import type { loader } from './compact/loader';
import stylesUrl from './remote.css?url';

const LazyDeviceSettings = lazy(async () => {
  const module = await import('../components/remote/RemoteDeviceSettings');

  return { default: module.RemoteDeviceSettings };
});

export { ErrorBoundary } from '../routes/remotes_.$id/ErrorBoundary';
export { shouldRevalidate } from './compact/shouldRevalidate';

export function Layout({ children }: { children: ReactNode }) {
  return <CompactLayout stylesUrl={stylesUrl}>{children}</CompactLayout>;
}

export default function RemoteRoot() {
  const syncTheme = useThemeStore((state) => state.syncTheme);
  useEffect(() => syncTheme(), [syncTheme]);
  const { isOpen, settingsHref, close } = useRemoteDeviceSettings();
  const rootData = useRootData<typeof loader>();
  const initialProfile = useRef(rootData?.profile ?? null);

  // A direct link includes the profile for hydration. Later opens load the
  // current session, including changes made in the room's settings.
  useEffect(() => {
    if (!isOpen) initialProfile.current = null;
  }, [isOpen]);

  return (
    <div className="bg-theme text-theme relative min-h-screen overflow-x-clip">
      <div
        aria-hidden="true"
        className="bg-theme pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        <div className="absolute -top-40 left-1/2 h-[32rem] w-[64rem] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(255,46,151,0.09),transparent_70%)] dark:bg-[radial-gradient(ellipse_at_center,rgba(255,46,151,0.14),transparent_70%)]" />
        <div className="absolute -right-32 bottom-0 h-[28rem] w-[48rem] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(0,217,255,0.06),transparent_70%)] dark:bg-[radial-gradient(ellipse_at_center,rgba(0,217,255,0.08),transparent_70%)]" />
      </div>
      <ToastViewport />
      <SiteLayout
        header={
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
            navigation={
              <>
                <a href="/rooms/explore" className={siteNavigationClassName}>
                  Rooms
                </a>
                <a href="/discovery/apps" className={siteNavigationClassName}>
                  Apps
                </a>
                <a
                  href="/remotes/join"
                  aria-current="page"
                  className={siteNavigationClassName}
                >
                  Remote
                </a>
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
                </Tooltip>
              </>
            }
          />
        }
        footer={<SiteFooter />}
      >
        <Outlet />
      </SiteLayout>
      {isOpen && (
        <Suspense
          fallback={
            <p role="status" className="sr-only">
              Loading settings...
            </p>
          }
        >
          <LazyDeviceSettings
            onClose={close}
            initialProfile={initialProfile.current}
          />
        </Suspense>
      )}
    </div>
  );
}
