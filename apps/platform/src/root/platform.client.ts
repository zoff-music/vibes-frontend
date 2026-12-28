import { initializeBrowserAnalytics } from '@vibes/api/browserAnalytics';
import { usePlaybackStore } from '@vibes/shared';
import * as root from '../root';
import { loadClientRootData } from '../routes/resources.roots/clientLoader';
import { desktopBridge } from '../utils/desktopBridge';
import { startDesktopWindow } from '../utils/desktopStart';
import {
  isDesktopShell,
  provisionalClientRootData,
  setClientRootData,
} from './clientRootData';
import { waitForCriticalStylesheet } from './criticalStylesheet';
import { DesktopDocument } from './DesktopDocument';

function startDesktop() {
  // Desktop transport and tray extrapolate from the playback anchor.
  // Keep the shared 1 Hz ticker only for host-mode queue advancement.
  usePlaybackStore.setState({ positionUpdates: 'host-only' });
  startDesktopWindow();
  // No server renderer runs in the desktop app. Its chrome renders at once
  // from what is known locally; the session and remote status follow.
  const rootData = provisionalClientRootData();
  const bridge = desktopBridge();
  if (bridge) {
    initializeBrowserAnalytics({
      desktop: {
        platform: bridge.platform,
        version: bridge.version,
        windowKind: rootData.floating ? 'floating' : 'main',
      },
    });
  }
  setClientRootData(rootData);
  void loadClientRootData().then(setClientRootData);
}

export async function platformRoot() {
  const desktopShell = isDesktopShell();
  if (desktopShell) {
    startDesktop();
  } else {
    initializeBrowserAnalytics();
    await waitForCriticalStylesheet();
  }

  return {
    ...root,
    ...(desktopShell && { default: DesktopDocument }),
    loaderPath: '/resources/roots',
  };
}
