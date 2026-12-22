import path from 'node:path';
import { type ServerRequest, startServer } from '@vibes/serve';
import { TV_PLAYER_PATH } from '@vibes/shared/tv-player';
import {
  embedBasePath,
  isEmbedPath,
  isRemotePath,
} from '../src/utils/platformPaths.ts';
import { prerender } from './prerender.ts';

const staticDir = path.resolve('dist/client');
const dev = process.env.NODE_ENV !== 'production';
const serviceName = process.env.OTEL_SERVICE_NAME ?? 'vibes-frontend-platform';
const dynamicImport = new Function('specifier', 'return import(specifier)') as (
  specifier: string,
) => Promise<unknown>;

function operationName(req: ServerRequest) {
  if (isEmbedPath(req.path)) return 'EmbedRoomPage';
  if (isRemotePath(req.path)) return 'RemotePage';

  if (req.path === '/') {
    return 'Home';
  }

  if (req.path === '/rooms/create') {
    return 'CreateRoomPage';
  }

  if (req.path.startsWith('/rooms/')) {
    return 'RoomPage';
  }

  if (req.path.startsWith('/callback')) {
    return 'OAuthCallbackPage';
  }

  if (req.path === '/favicon.ico' || req.path.includes('.')) {
    return 'StaticAsset';
  }

  return 'FrontendRoute';
}

startServer({
  name: 'Vibes platform',
  dev,
  port: process.env.PORT || 3000,
  metricsPort: process.env.INTERNAL_PORT || process.env.METRICS_PORT || 3002,
  staticDir,
  assets: {
    path: '/assets',
    staticDir: path.join(staticDir, 'assets'),
  },
  metricsSkipPaths: ['/assets/'],
  previousManifestBases: ['/remotes', embedBasePath],
  frameAllowedPath: embedBasePath,
  fileFrameAllowedPath: TV_PLAYER_PATH,
  staticContentTypes: {
    '/.well-known/apple-app-site-association': 'application/json',
  },
  operationName,
  serviceName,
  mode: {
    type: 'ssr',
    prerender,
    loadBuild: () => dynamicImport('../dist/server/index.js'),
    criticalCss: process.env.CRITICAL_CSS !== 'false',
  },
});
