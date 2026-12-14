import { detectSystem } from '@vibes/shared/system';
import { publishedDesktopVersion } from './utils/publishedVersion';

export function clientLoader() {
  return {
    system: detectSystem(navigator.userAgent),
    // The release feed only controls desktop download links. In particular
    // it must never hold up the mobile store links or the rest of the page.
    version: publishedDesktopVersion(),
  };
}
