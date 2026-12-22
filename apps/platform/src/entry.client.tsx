import deployment from 'virtual:smolter/deployment';
import routes from 'virtual:smolter/routes';
import type { RootModule } from '@kasperrt/smolter/preact';
import {
  configureApplication,
  mountApplication,
} from '@kasperrt/smolter/preact/client';
import { applicationEnvironment } from '@vibes/shared/navigation';
import { safeWrapAsync } from '@vibes/shared/wrap';
import { render } from 'preact';
import { StartupError } from './components/errors/StartupError';
import {
  isEmbedPath,
  isRemotePath,
  platformRoutes,
} from './utils/platformPaths';

// Choose the document before importing playback, remembered-room settings,
// desktop support or automatic analytics. Pairing URLs must stay out of the tracker.
async function loadRoot(pathname: string) {
  if (isEmbedPath(pathname)) return import('./root/EmbedRoot');
  if (isRemotePath(pathname)) return import('./root/RemoteRoot');
  const { platformRoot } = await import('./root/platform.client');
  return platformRoot();
}

async function start() {
  configureApplication(applicationEnvironment);
  const root = await loadRoot(location.pathname);
  return mountApplication(platformRoutes(routes), root as RootModule, {
    deployment,
  });
}

// The original module can finish after a same-origin retry. Only one copy
// may attach a router, register analytics or hydrate this document.
if (!document.documentElement.dataset.zoffStarted) {
  document.documentElement.dataset.zoffStarted = 'true';
  const [startupError, router] = await safeWrapAsync(start());

  if (import.meta.hot) {
    import.meta.hot.dispose(() => router?.dispose());
  }

  if (startupError) {
    console.error('Unable to start Zoff', startupError);
    const target = document.getElementById('root') ?? document.body;
    render(<StartupError />, target);
  }
}
