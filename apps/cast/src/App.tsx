import {
  getRoomAnalyticsPath,
  type PlausiblePageview,
  plausibleClient,
} from '@vibes/api';
import { PlaybackActivityProvider, usePlaybackHeartbeat } from '@vibes/shared';
import { DebugConsole, ToastViewport } from '@vibes/ui/web';
import { useEffect, useMemo } from 'preact/compat';
import { ActiveView } from './components/ActiveView';
import { CastErrorBoundary } from './components/CastErrorBoundary';
import { CastProvider, useCast } from './components/CastProvider';
import { IdleView } from './components/IdleView';
import type { CastLoaderData } from './routes/$/clientLoader';

const CastAppContent = () => {
  const { currentPlaylistItem, debugMode, roomId } = useCast();

  const pageview = useMemo<PlausiblePageview>(
    () => ({
      path: roomId ? getRoomAnalyticsPath(roomId) : '/casting/receiver',
      surface: 'cast',
      app_platform: 'google-cast',
      device_class: 'tv',
    }),
    [roomId],
  );
  useEffect(() => {
    void plausibleClient.trackPageview(pageview);
  }, [pageview]);
  const heartbeat = usePlaybackHeartbeat(roomId, () =>
    plausibleClient.trackPlayback(pageview),
  );

  return (
    <>
      <div className="bg-cast-shell text-text dark:bg-cast-shell-dark dark:text-dark-text relative flex h-screen w-screen items-center justify-center overflow-hidden [&_*]:animate-none! [&_*]:backdrop-blur-none! [&_*]:transition-none!">
        <div className="relative z-10 flex h-full w-full items-center justify-center">
          <PlaybackActivityProvider value={heartbeat}>
            {currentPlaylistItem && <ActiveView />}
          </PlaybackActivityProvider>
          {!currentPlaylistItem && <IdleView />}
        </div>
      </div>
      {debugMode && <DebugConsole enabled />}
    </>
  );
};

interface AppProps {
  loaderData: CastLoaderData;
}

export const App = ({ loaderData }: AppProps) => {
  return (
    <CastErrorBoundary>
      <CastProvider loaderData={loaderData}>
        <ToastViewport />
        <CastAppContent />
      </CastProvider>
    </CastErrorBoundary>
  );
};
