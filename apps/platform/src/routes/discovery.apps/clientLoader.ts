import { getDesktopRelease } from '@vibes/api';
import { detectSystem } from '@vibes/shared/system';
import { publishedDesktopRelease } from './utils/publishedRelease';

export function clientLoader() {
  return {
    system: detectSystem(navigator.userAgent),
    // The release feed only controls desktop download links. In particular
    // it must never hold up the mobile store links or the rest of the page.
    release: publishedDesktopRelease(getDesktopRelease),
  };
}
