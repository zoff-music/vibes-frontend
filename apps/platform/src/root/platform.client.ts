import { initializeBrowserAnalytics } from '@vibes/api/browserAnalytics';
import { configureCast } from '@vibes/shared/cast';
import { syncRoomLibraryCookie } from '@vibes/shared/room-library';
import * as root from '../root';
import { isGoogleCastSupportedBrowser } from '../services/cast/constants';
import { waitForCriticalStylesheet } from './criticalStylesheet';

export async function platformRoot() {
  initializeBrowserAnalytics();
  configureCast(
    isGoogleCastSupportedBrowser(),
    async () => (await import('../services/cast')).castManager,
  );
  const unsubscribe = syncRoomLibraryCookie();
  if (import.meta.hot) import.meta.hot.dispose(unsubscribe);
  await waitForCriticalStylesheet();
  return { ...root, loaderPath: '/resources/roots' };
}
