import { redirect } from '@kasperrt/smolter/preact';

// These addresses reach the room wildcard. Match only former guide names so
// rooms called "discover" or "discovery" keep their normal room panels.
const destinations = new Map([
  ['/discover/listen-together', '/discovery/listening'],
  ['/discover/shared-music-queue', '/discovery/queue'],
  ['/discover/music-room', '/discovery/rooms'],
  ['/discover/apps', '/discovery/apps'],
  ['/discover/tv', '/discovery/apps#tv-and-cast'],
  ['/discovery/tvs', '/discovery/apps#tv-and-cast'],
  ['/discovery/watch-together', '/discovery/watching'],
  ['/discovery/watch-party', '/discovery/cinema'],
  ['/discovery/watch-queue', '/discovery/videos'],
  ['/discover/party-music', '/discovery/queue#party-requests'],
  ['/discovery/parties', '/discovery/queue#party-requests'],
]);

export function redirectRetiredGuide(request: Request, roomId?: string) {
  if (roomId !== 'discover' && roomId !== 'discovery') return;
  const url = new URL(request.url);
  const to = destinations.get(url.pathname.replace(/\/$/, ''));
  if (!to) return;

  const target = new URL(to, url);
  throw redirect(target.pathname + url.search + target.hash, 301);
}
