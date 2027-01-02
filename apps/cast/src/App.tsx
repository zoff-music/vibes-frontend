import { PlaybackActivityProvider } from '@vibes/shared';
import { DebugConsole, ToastViewport } from '@vibes/ui/web';
import { usePageActivity } from '@vibes/ui/web/smolter';
import { ActiveView } from './components/ActiveView';
import { CastErrorBoundary } from './components/CastErrorBoundary';
import { CastProvider, useCast } from './components/CastProvider';
import { IdleView } from './components/IdleView';
import type { CastLoaderData } from './routes/$/clientLoader';

const CastAppContent = () => {
  const { currentPlaylistItem, debugMode, roomId } = useCast();

  const heartbeat = usePageActivity({ surface: 'cast', roomId });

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
