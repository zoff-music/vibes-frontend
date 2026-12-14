import {
  Outlet,
  Routes,
  useURLLocation as useLocation,
} from '@kasperrt/smolter/preact';
import { isBrowserDebugEnabled, safeWrapAsync } from '@vibes/shared';
import { useThemeStore } from '@vibes/shared/themeStore';
import { ToastViewport } from '@vibes/ui/web';
import { MotionConfig } from 'framer-motion';
import {
  type ComponentType,
  lazy,
  memo,
  Suspense,
  useEffect,
  useLayoutEffect,
  useState,
} from 'preact/compat';
import { DesktopLoading } from './components/desktop/DesktopLoading';
import { Background } from './components/layout/Background';
import { SiteLayout } from './components/layout/SiteLayout';
import { RoomSession } from './components/player/RoomSession';
import { RemoteControlProvider } from './components/remote/RemoteControlProvider';
import { useAppRootData } from './root/clientRootData';
import type { RootLoaderData } from './root/loader';
import { updateNavigationHistory } from './utils/navigationHistory';

const DesktopShell = lazy(async () => {
  const module = await import('./components/desktop/DesktopShell');
  return { default: module.DesktopShell };
});

type DebugConsoleComponent = ComponentType;

const importDebugConsole = () =>
  import('@vibes/ui/web/components/DebugConsole');

function DebugConsoleLoader() {
  const debugEnabled = isBrowserDebugEnabled();
  const [DebugConsole, setDebugConsole] =
    useState<DebugConsoleComponent | null>(null);

  useEffect(() => {
    if (!debugEnabled) return;

    let isMounted = true;

    const loadDebugConsole = async () => {
      const [loadErr, module] = await safeWrapAsync(importDebugConsole());

      if (!isMounted || loadErr || !module?.DebugConsole) {
        if (loadErr) {
          console.error('[DebugConsole] Failed to load', loadErr);
        }

        return;
      }

      setDebugConsole(() => module.DebugConsole);
    };

    loadDebugConsole();

    return () => {
      isMounted = false;
    };
  }, [debugEnabled]);

  if (!debugEnabled || !DebugConsole) return null;

  return <DebugConsole />;
}

export function App() {
  const rootData = useAppRootData() ?? null;

  return <AppContent rootData={rootData} />;
}

interface AppContentProps {
  rootData: RootLoaderData | null;
}

const AppContent = memo(function AppContent({ rootData }: AppContentProps) {
  const location = useLocation();
  const syncTheme = useThemeStore((state) => state.syncTheme);

  useLayoutEffect(() => {
    syncTheme();
  }, [syncTheme]);

  useLayoutEffect(() => {
    updateNavigationHistory(location.pathname);
  }, [location.pathname]);

  return (
    <MotionConfig reducedMotion="user">
      <DebugConsoleLoader />
      <ToastViewport compact={Boolean(rootData?.desktop)} />
      {!rootData?.desktop && <Background />}

      {/* The tray popover only mirrors the playing window; it never plays. */}
      {rootData?.tray && <Outlet />}
      {!rootData?.tray && (
        <RemoteControlProvider initialRemote={rootData?.remoteStatus}>
          {rootData?.floating && (
            <>
              <RoomSession />
              <Outlet>
                <Routes fallback={<DesktopLoading />} />
              </Outlet>
            </>
          )}
          {rootData?.desktop && !rootData.floating && (
            <Suspense fallback={<DesktopLoading />}>
              <DesktopShell>
                <RoomSession />
                <Outlet>
                  <Routes fallback={<DesktopLoading />} />
                </Outlet>
              </DesktopShell>
            </Suspense>
          )}
          {!rootData?.desktop && !rootData?.floating && (
            <>
              <RoomSession />
              <SiteLayout>
                <Outlet />
              </SiteLayout>
            </>
          )}
        </RemoteControlProvider>
      )}
    </MotionConfig>
  );
});
