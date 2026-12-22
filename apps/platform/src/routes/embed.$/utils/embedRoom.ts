import { safeWrap } from '@vibes/shared/wrap';
import { embedBasePath } from '../../../utils/platformPaths';

// Parse the raw pathname once. Smolter params may already be decoded.
export function embedRoomId(url: URL) {
  const prefix = `${embedBasePath}/`;
  if (!url.pathname.startsWith(prefix)) return null;
  const [error, id] = safeWrap(() =>
    decodeURIComponent(url.pathname.slice(prefix.length)),
  );
  if (error || !id || id.includes('/')) return null;
  return id;
}
