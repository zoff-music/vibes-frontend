import fileRoutes from 'virtual:smolter/routes';
import type { RootModule } from '@kasperrt/smolter/preact';
import { configureApplication } from '@kasperrt/smolter/preact/client';
import {
  dispatchRoute,
  renderApplication,
} from '@kasperrt/smolter/preact/server';
import { staticRoutes } from '@kasperrt/smolter/utils';
import { documentPreloads as createDocumentPreloads } from '@vibes/serve/assets';
import { applicationEnvironment } from '@vibes/shared/navigation';
import {
  ArtworkRevealScript,
  fontPreloadUrls,
  ThemeScript,
} from '@vibes/ui/web';
import stylesUrl from './index.css?url';
import * as root from './root';
import { loader as compactLoader } from './root/compact/loader';
import * as embedRoot from './root/EmbedRoot';
import embedStyles from './root/embed.css?url';
import { loader } from './root/loader';
import * as remoteRoot from './root/RemoteRoot';
import remoteStyles from './root/remote.css?url';
import {
  embedBasePath,
  isEmbedPath,
  isRemotePath,
  platformRoutes,
} from './utils/platformPaths';

configureApplication(applicationEnvironment);

export const clientAssetBase = import.meta.env.BASE_URL;

// Room artwork (the largest paint) comes from YouTube's image host: open that connection from the
// Link header and Early Hints, which add nothing to the document's first-round-trip bytes. The
// embed origins are left alone: an earlier embed moves its own layout shift into the load window.
const providerPreconnects = ['<https://i.ytimg.com>; rel=preconnect'];

const documents = {
  platform: {
    root: { ...root, loader },
    clientModule: 'src/root/platform.client.ts',
    preloads: [
      ...createDocumentPreloads(stylesUrl, fontPreloadUrls),
      ...providerPreconnects,
    ],
  },
  remote: {
    root: { ...remoteRoot, loader: compactLoader },
    clientModule: 'src/root/RemoteRoot.tsx',
    preloads: createDocumentPreloads(remoteStyles, fontPreloadUrls),
  },
  embed: {
    root: { ...embedRoot, loader: compactLoader },
    clientModule: 'src/root/EmbedRoot.tsx',
    preloads: createDocumentPreloads(embedStyles, []),
  },
};

function documentFor(pathname: string) {
  if (isEmbedPath(pathname)) return documents.embed;
  if (isRemotePath(pathname)) return documents.remote;
  return documents.platform;
}

export function documentAssets(pathname: string) {
  const { clientModule, preloads } = documentFor(pathname);
  // The build manifest retains the discovered file route for custom mounts.
  const routePath = isEmbedPath(pathname)
    ? `/embed${pathname.slice(embedBasePath.length)}`
    : pathname;
  return { clientModule, preloads, routePath };
}

export const routes = platformRoutes(fileRoutes);
const dataRoutes = staticRoutes(routes);

// The shell embeds the same pre-paint scripts as the SSR document. The tray
// reuses Platform's static markup and CSS without loading the app.
export async function renderDesktopFragments() {
  const [{ renderToString }, { TrayPlayer }] = await Promise.all([
    import('preact-render-to-string'),
    import('./components/desktop/TrayPlayer'),
  ]);
  return {
    artwork: renderToString(<ArtworkRevealScript />),
    theme: renderToString(<ThemeScript />),
    tray: renderToString(<TrayPlayer />),
  };
}

export const handleDataRequest = (request: Request) =>
  dispatchRoute(request, dataRoutes);

export default function handleRequest(request: Request, entry: string) {
  return renderApplication(
    request,
    routes,
    documentFor(new URL(request.url).pathname).root as RootModule,
    entry,
    { earlyHydration: true },
  );
}
