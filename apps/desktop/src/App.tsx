import { useThemeStore } from '@vibes/shared/themeStore';
import { ToastViewport } from '@vibes/ui/web';
import { MotionConfig } from 'framer-motion';
import { lazy, Suspense, useLayoutEffect } from 'preact/compat';
import { DesktopLoading } from './components/DesktopLoading';
import { DesktopShell } from './components/DesktopShell';
import { RemoteControlProvider } from './components/RemoteControlProvider';
import { RoomLibrary } from './components/RoomLibrary';
import { RoomSession } from './components/RoomSession';
import { useWindowLocation } from './hooks/useWindowLocation';
import { currentRoomId, openLocalLink } from './utils/navigation';

const DesktopCreateRoom = lazy(async () => ({
  default: (await import('./components/DesktopCreateRoom')).DesktopCreateRoom,
}));

interface AppProps {
  floating: boolean;
}

export function App({ floating }: AppProps) {
  const location = useWindowLocation();
  const roomId = currentRoomId(location.pathname);
  const creating = location.pathname === '/rooms/create';
  useLayoutEffect(() => {
    useThemeStore.getState().syncTheme();
    document.addEventListener('click', openLocalLink);
    return () => document.removeEventListener('click', openLocalLink);
  }, []);
  return (
    <MotionConfig reducedMotion="user">
      <ToastViewport compact />
      <RemoteControlProvider floating={floating}>
        {floating && <RoomSession roomId={roomId} floating />}
        {!floating && (
          <DesktopShell>
            <RoomSession roomId={roomId} floating={false} />
            {!roomId && !creating && <RoomLibrary />}
            {creating && (
              <Suspense fallback={<DesktopLoading />}>
                <DesktopCreateRoom />
              </Suspense>
            )}
          </DesktopShell>
        )}
      </RemoteControlProvider>
    </MotionConfig>
  );
}
