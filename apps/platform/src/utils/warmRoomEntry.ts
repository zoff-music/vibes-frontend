import { safeWrapAsync } from '@vibes/shared';

const YOUTUBE_ORIGINS = [
  'https://www.youtube.com',
  'https://www.youtube-nocookie.com',
  'https://i.ytimg.com',
];

let warmed = false;
let loadedView:
  | typeof import('../routes/$id.$/components/RoomView').RoomView
  | undefined;

export async function loadWebRoomView() {
  if (loadedView) return;
  const module = await import('../routes/$id.$/components/RoomView');
  loadedView = module.RoomView;
}

export function getLoadedWebRoomView() {
  return loadedView;
}

/** A tile already preloads its route on intent. Start the lazy room view
 * alongside it, without contacting a provider or joining that room. */
export function warmRoomView() {
  if (!loadedView) void safeWrapAsync(loadWebRoomView());
}

/**
 * A visitor focusing or typing into the room field is about to open a room. Fetch the room view and
 * player code, open YouTube's connections and load its small iframe API now, so the room renders and
 * its player starts as soon as they press Enter. Nothing here plays media or opens room streams.
 */
export function warmRoomEntry() {
  if (warmed || typeof document === 'undefined') return;

  warmed = true;

  for (const origin of YOUTUBE_ORIGINS) {
    if (
      document.head.querySelector(`link[rel="preconnect"][href="${origin}"]`)
    ) {
      continue;
    }

    const link = document.createElement('link');
    link.rel = 'preconnect';
    link.href = origin;
    document.head.append(link);
  }

  warmRoomView();
  void safeWrapAsync(import('@vibes/ui/web/player/VideoPlayer'));
  void safeWrapAsync(
    import('@vibes/ui/web/player/youtube').then(({ loadYouTubeApi }) =>
      loadYouTubeApi(),
    ),
  );
}
