import { detectSystem } from '@vibes/shared/system';
import { publishedDesktopVersion } from './utils/publishedVersion';

export async function clientLoader() {
  return {
    system: detectSystem(navigator.userAgent),
    version: await publishedDesktopVersion(),
  };
}
