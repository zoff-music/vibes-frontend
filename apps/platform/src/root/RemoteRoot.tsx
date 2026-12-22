import { Outlet } from '@kasperrt/smolter/preact';
import { useThemeStore } from '@vibes/shared/themeStore';
import navigationStyles from '@vibes/tailwind/navigation.css?inline';
import { ToastViewport } from '@vibes/ui/web';
import { type ReactNode, useEffect } from 'preact/compat';
import { SiteLayout } from '../components/layout/SiteLayout';
import { CompactLayout } from './CompactLayout';
import stylesUrl from './remote.css?url';

export { ErrorBoundary } from '../routes/remotes_.$id/ErrorBoundary';
export { shouldRevalidate } from './compact/shouldRevalidate';

export function Layout({ children }: { children: ReactNode }) {
  return (
    <CompactLayout stylesUrl={stylesUrl} navigationStyles={navigationStyles}>
      {children}
    </CompactLayout>
  );
}

export default function RemoteRoot() {
  const syncTheme = useThemeStore((state) => state.syncTheme);
  useEffect(() => syncTheme(), [syncTheme]);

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
      <SiteLayout>
        <Outlet />
      </SiteLayout>
    </div>
  );
}
