import deployment from 'virtual:smolter/deployment';
import routes from 'virtual:smolter/routes';
import type { RootModule } from '@kasperrt/smolter/preact';
import {
  configureApplication,
  mountApplication,
} from '@kasperrt/smolter/preact/client';
import { applicationEnvironment } from '@vibes/shared/navigation';
import * as root from './root';

configureApplication(applicationEnvironment);

const router = mountApplication(routes, root as RootModule, { deployment });

// This also loads Vite's dev client before Smolter reads the hydration
// namespace. Otherwise the embed can mount a second queue below the SSR one.
if (import.meta.hot) {
  import.meta.hot.dispose(async () => {
    (await router).dispose();
  });
}
