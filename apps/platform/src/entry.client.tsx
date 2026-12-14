import deployment from 'virtual:smolter/deployment';
import routes from 'virtual:smolter/routes';
import type { RootModule } from '@kasperrt/smolter/preact';
import {
  configureApplication,
  mountApplication,
} from '@kasperrt/smolter/preact/client';
import { initializeBrowserAnalytics } from '@vibes/api/browserAnalytics';
import { usePlaybackStore } from '@vibes/shared';
import { applicationEnvironment } from '@vibes/shared/navigation';
import { safeWrapAsync } from '@vibes/shared/wrap';
import { render } from 'preact';
import { StartupError } from './components/errors/StartupError';
import * as root from './root';
import {
  isDesktopShell,
  provisionalClientRootData,
  setClientRootData,
} from './root/clientRootData';
import { waitForCriticalStylesheet } from './root/criticalStylesheet';
import { DesktopDocument } from './root/DesktopDocument';
import { loadClientRootData } from './routes/resources.root/clientLoader';
import { desktopBridge } from './utils/desktopBridge';
import { startDesktopWindow } from './utils/desktopStart';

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
        windowKind: rootData.tray
          ? 'tray'
          : rootData.floating
            ? 'floating'
            : 'main',
      },
    });
  }
  setClientRootData(rootData);
  void loadClientRootData().then(setClientRootData);
}

// The original module can finish after a same-origin retry. Only one copy
// may attach a router, register analytics or hydrate this document.
if (!document.documentElement.dataset.zoffStarted) {
  document.documentElement.dataset.zoffStarted = 'true';
  configureApplication(applicationEnvironment);
  const desktopShell = isDesktopShell();
  if (desktopShell) {
    startDesktop();
  } else {
    initializeBrowserAnalytics();
    await waitForCriticalStylesheet();
  }

  const [startupError] = await safeWrapAsync(
    mountApplication(
      routes,
      {
        ...root,
        ...(desktopShell && { default: DesktopDocument }),
        loaderPath: '/resources/root',
      } as RootModule,
      { deployment },
    ),
  );

  if (startupError) {
    console.error('Unable to start Zoff', startupError);
    const target = document.getElementById('root') ?? document.body;
    render(<StartupError />, target);
  }
}
