import { useLoaderData } from '@kasperrt/smolter/preact';
import { PlaybackActivityProvider } from '@vibes/shared';
import { usePageActivity } from '@vibes/ui/web/smolter';
import { activityAction } from '../../constants/activities';
import { EmbedRoomView } from './components/room-view';
import type { loader } from './loader';

export { clientAction } from './clientAction';
export { clientLoader } from './clientLoader';
export { EmbedRoomErrorBoundary as ErrorBoundary } from './components/error-boundary';
export { EmbedRoomHydrateFallback as HydrateFallback } from './components/hydrate-fallback';
export { embedRoomMeta as meta } from './meta';
export { shouldRevalidate } from './shouldRevalidate';

export default function EmbedRoomRoute() {
  const loaderData = useLoaderData<typeof loader>();
  const heartbeat = usePageActivity({
    action: activityAction,
    surface: 'embed',
    roomId: loaderData.roomId,
  });

  return (
    <PlaybackActivityProvider value={heartbeat}>
      <EmbedRoomView key={loaderData.roomId} loaderData={loaderData} />
    </PlaybackActivityProvider>
  );
}

export { loader } from './loader';
