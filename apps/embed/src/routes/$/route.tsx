import { useLoaderData } from '@kasperrt/smolter/preact';
import {
  getRoomAnalyticsPath,
  type PlausiblePageview,
  plausibleClient,
} from '@vibes/api';
import { PlaybackActivityProvider, usePlaybackHeartbeat } from '@vibes/shared';
import { useEffect } from 'preact/compat';
import { clientAction } from './clientAction';
import { EmbedRoomView } from './components/room-view';
import type { loader } from './loader';
import { shouldRevalidate } from './shouldRevalidate';

export { embedRoomClientLoader as clientLoader } from './clientLoader';
export { EmbedRoomErrorBoundary as ErrorBoundary } from './components/error-boundary';
export { EmbedRoomHydrateFallback as HydrateFallback } from './components/hydrate-fallback';
export { embedRoomMeta as meta } from './meta';
export { clientAction, shouldRevalidate };

function embedPageview(roomId: string): PlausiblePageview {
  return {
    path: getRoomAnalyticsPath(roomId),
    surface: 'embed',
    app_platform: 'browser',
    embed_context: window.self === window.top ? 'standalone' : 'iframe',
  };
}

export default function EmbedRoomRoute() {
  const loaderData = useLoaderData<typeof loader>();

  useEffect(() => {
    void plausibleClient.trackPageview(embedPageview(loaderData.roomId));
  }, [loaderData.roomId]);
  const heartbeat = usePlaybackHeartbeat(loaderData.roomId, (roomId) =>
    plausibleClient.trackPlayback(embedPageview(roomId)),
  );

  return (
    <PlaybackActivityProvider value={heartbeat}>
      <EmbedRoomView loaderData={loaderData} />
    </PlaybackActivityProvider>
  );
}

export { loader } from './loader';
