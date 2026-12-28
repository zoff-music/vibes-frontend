import { readFile } from 'node:fs/promises';
import type { IncomingHttpHeaders } from 'node:http';
import path from 'node:path';
import { constants as zlibConstants } from 'node:zlib';
import {
  type RouteAssets,
  routePreloads,
} from '@kasperrt/smolter/utils/assets';
import {
  createRequestHandler,
  type ServerBuild,
} from '@kasperrt/smolter/utils/http';
import { getThemeFromCookies } from '@vibes/shared/theme-cookie';
import { safeWrapAsync } from '@vibes/shared/wrap';
import compression from 'compression';
import express, { type Request, type Response } from 'express';
import type { Manifest } from 'vite';
import { createCriticalCss } from './criticalCss.ts';
import { startDefaultMetrics } from './metrics.ts';
import { createMetricsApp } from './metricsApp.ts';
import {
  createBodySizeLimitMiddleware,
  createFrameProtectionMiddleware,
  createMetricsMiddleware,
  createOriginProtectionMiddleware,
  createTracingMiddleware,
} from './middleware.ts';
import { precompressedAssets } from './precompressed.ts';
import {
  clientEntryPreloads,
  isModulePreload,
  modulePreloadHrefs,
  sendDocumentPreloads,
  staticDocumentPreloads,
} from './preloads.ts';
import { initTracing } from './tracing.ts';

interface ApplicationBuild extends ServerBuild {
  clientAssetBase: string;
  documentPreloads?: string[];
  documentAssets?: (pathname: string) => {
    clientModule: string;
    preloads: string[];
    routePath: string;
  };
}

export type ServerRequest = Request;

const defaultBodySizeLimitBytes = 1024 * 1024;

export interface PrerenderVariant {
  /** Picks the prerendered variant, e.g. the visitor's OS; undefined skips variants. */
  select: (path: string, headers: IncomingHttpHeaders) => string | undefined;
  /** Request headers the choice depends on, sent as `Vary`. */
  vary: string[];
}

export interface PrerenderConfig {
  paths: string[];
  directory: string;
  /** Prerendered files are `<theme>.html`, or `<theme>.<variant>.html`. */
  variant?: PrerenderVariant;
}

type ServerMode =
  | {
      type: 'ssr';
      loadBuild: () => Promise<unknown>;
      /** Inline per-document critical CSS built by `@vibes/serve/critical-css/vite`. */
      criticalCss?: boolean;
      prerender?: PrerenderConfig;
    }
  | {
      type: 'spa';
      basePath: string;
      fallbackFile: string;
    };

export interface ServerConfig {
  name: string;
  dev: boolean;
  port: number | string;
  metricsPort: number | string;
  staticDir: string;
  assets: {
    path: string;
    staticDir: string;
  };
  metricsSkipPaths?: string[];
  /** Old tabs check the deployment manifest at their original mount point. */
  previousManifestBases?: string[];
  staticContentTypes?: Record<string, string>;
  bodySizeLimitBytes?: number;
  frameAllowedPath?: string;
  fileFrameAllowedPath?: string;
  operationName: (req: Request) => string;
  serviceName: string;
  mode: ServerMode;
}

function resolveBodySizeLimitBytes(config: ServerConfig) {
  if (config.bodySizeLimitBytes) {
    return config.bodySizeLimitBytes;
  }

  const parsed = Number.parseInt(process.env.BODY_SIZE_LIMIT_BYTES ?? '', 10);

  if (Number.isFinite(parsed) && parsed > 0) {
    return parsed;
  }

  return defaultBodySizeLimitBytes;
}

async function setupRoutes(app: express.Express, config: ServerConfig) {
  if (config.dev) {
    const vite = await import('vite');
    const devServer = await vite.createServer({
      server: { middlewareMode: true },
    });
    app.use(devServer.middlewares);

    return;
  }

  const staticBase = config.assets.path.replace(/\/assets\/?$/, '') || '/';
  const basePathPrefix = staticBase.replace(/\/$/, '');
  const dataEndpoint = `${basePathPrefix}/_vibes`;
  app.get(
    [basePathPrefix, ...(config.previousManifestBases ?? [])].flatMap(
      (prefix) => [
        `${prefix}/_vibes-manifest.json`,
        `${prefix}/smolter-manifest.json`,
      ],
    ),
    (_req, res) => {
      res.set({
        'Cache-Control': 'no-store',
        'Access-Control-Allow-Origin': '*',
        'Cross-Origin-Resource-Policy': 'cross-origin',
      });
      res.sendFile(path.resolve(config.staticDir, '_vibes-manifest.json'));
    },
  );

  const assetRouter = express.Router();
  assetRouter.use((_req, res, next) => {
    res.set('Access-Control-Allow-Origin', '*');
    res.set('Cross-Origin-Resource-Policy', 'cross-origin');
    res.set('Timing-Allow-Origin', '*');
    next();
  });
  assetRouter.get('/robots.txt', (_req, res) => {
    // Crawlers must be able to fetch CDN assets when rendering public pages.
    // This host never serves application documents or API responses.
    res
      .set('Cache-Control', 'public, max-age=3600')
      .type('text/plain')
      .send('User-agent: *\nAllow: /\n');
  });
  assetRouter.use(
    config.assets.path,
    await precompressedAssets(config.assets.staticDir),
    express.static(config.assets.staticDir, {
      immutable: true,
      maxAge: '1y',
      index: false,
      redirect: false,
    }),
  );
  const publicFiles = express.static(config.staticDir, {
    maxAge: '1h',
    index: false,
    redirect: false,
  });
  const publicImages = express.Router();
  publicImages.use((req, res, next) => {
    // Public images only: never expose documents, data or app routes here.
    if (!/\.(?:png|webp|avif|jpe?g|gif|svg|ico|woff2?)$/i.test(req.path)) {
      next();

      return;
    }

    publicFiles(req, res, next);
  });
  assetRouter.use(staticBase, publicImages);
  app.use((req, res, next) => {
    if (!process.env.ASSET_HOST || req.hostname !== process.env.ASSET_HOST) {
      next();

      return;
    }

    // This hostname has no SSR/API fallback, including for missing chunks.
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.set('Cache-Control', 'no-store').sendStatus(405);

      return;
    }

    assetRouter(req, res, () => {
      res.set('Cache-Control', 'no-store').sendStatus(404);
    });
  });

  app.use(
    config.assets.path,
    await precompressedAssets(config.assets.staticDir),
  );

  if (config.mode.type === 'ssr') {
    app.use(
      config.assets.path,
      express.static(config.assets.staticDir, {
        immutable: true,
        maxAge: '1y',
      }),
    );
    app.use(staticBase, publicImages);
    const staticOptions: Parameters<typeof express.static>[1] = {
      maxAge: '1h',
      index: false,
      redirect: false,
      setHeaders(res, filePath) {
        const routePath = `/${path.relative(config.staticDir, filePath).split(path.sep).join('/')}`;
        const contentType = config.staticContentTypes?.[routePath];

        if (contentType) {
          res.setHeader('Content-Type', contentType);
        }
      },
    };

    app.use(
      '/.well-known',
      express.static(path.join(config.staticDir, '.well-known'), staticOptions),
    );
    const prerender = config.mode.prerender;
    if (prerender) {
      for (const route of prerender.paths) {
        app.get(route, (req, res, next) => {
          res.vary('Cookie');
          const cookies = req.headers.cookie ?? '';
          // Signed-in visitors need the request-time session and remote status.
          if (/(?:^|;)\s*session=[^;]+/.test(cookies)) return next();
          const theme = getThemeFromCookies(cookies);

          const variant = prerender.variant?.select(route, req.headers);
          if (variant) res.vary(prerender.variant?.vary.join(', ') ?? '');

          res.set('Cache-Control', 'no-cache');
          const file = variant ? `${theme}.${variant}.html` : `${theme}.html`;
          res.sendFile(path.join(route.slice(1), file), {
            root: prerender.directory,
          });
        });
      }
    }
    app.use(express.static(config.staticDir, staticOptions));

    const application = (await config.mode.loadBuild()) as ApplicationBuild;
    const inlineCriticalCss = createCriticalCss({
      enabled: config.mode.criticalCss === true,
      clientDir: config.staticDir,
    });
    const criticalCss = config.mode.criticalCss === true;
    const build: ApplicationBuild = {
      ...application,
      default: async (request, entry) =>
        inlineCriticalCss(
          await application.default(request, entry),
          request,
          // Chromium preloads modules from the 103 Early Hints; other engines (Safari only honours
          // preconnect there) get them as compact markup instead of a large final Link header.
          /"Chromium"/.test(request.headers.get('sec-ch-ua') ?? '')
            ? []
            : modulePreloadHrefs(documentLinks(new URL(request.url).pathname)),
        ),
    };
    const manifest = JSON.parse(
      await readFile(
        path.join(config.staticDir, '.vite/manifest.json'),
        'utf8',
      ),
    ) as Manifest;
    const routeAssets: RouteAssets[] = JSON.parse(
      await readFile(
        path.join(config.staticDir, '.vite/route-assets.json'),
        'utf8',
      ),
    );
    const client = Object.values(manifest).find((item) => item.isEntry);

    if (!client)
      throw new Error('Client entry is missing from the Vite manifest');

    const clientAssetBase = build.clientAssetBase || staticBase;
    const entry = `${clientAssetBase.replace(/\/$/, '')}/${client.file}`;
    const entryLinks = clientEntryPreloads(manifest, client, clientAssetBase);
    const rootLinks = new Map<string, string[]>();
    function documentLinks(pathname: string) {
      const assets = build.documentAssets?.(pathname);
      const links = assets?.preloads ?? build.documentPreloads ?? [];
      const module = assets?.clientModule;
      if (module && !rootLinks.has(module)) {
        const chunk = manifest[module];
        if (!chunk) throw new Error(`Missing document module: ${module}`);
        rootLinks.set(
          module,
          clientEntryPreloads(manifest, chunk, clientAssetBase),
        );
      }
      const matched = routePreloads(
        routeAssets,
        assets?.routePath ?? pathname,
        clientAssetBase,
      )
        .split(/,\s*(?=<)/)
        .filter(Boolean);
      return [
        ...new Set([
          ...links,
          ...entryLinks,
          ...(module ? (rootLinks.get(module) ?? []) : []),
          ...matched,
        ]),
      ];
    }

    app.use((req, res, next) => {
      if (
        req.path !== dataEndpoint &&
        (req.method === 'GET' || req.method === 'HEAD')
      ) {
        res.set(
          'Cache-Control',
          req.headers.cookie ? 'private, no-cache' : 'no-cache',
        );
        const preloads = documentLinks(req.path);

        if (criticalCss) {
          // Early Hints carry every preload; the final Link header drops module preloads, which
          // keeps the first round trip under 14 kB (see the document wrapper above).
          sendDocumentPreloads(req, res, preloads, {
            // Documents also render their font and stylesheet preloads in <head>, so the final
            // header needs only what markup cannot carry early (preconnects).
            inMarkup: (link) =>
              isModulePreload(link) || /;\s*rel=preload\b/.test(link),
          });
        } else {
          sendDocumentPreloads(req, res, preloads);
        }
      }

      next();
    });
    // Keep the previous build's open tabs functional until deployment recovery reloads them.
    const previousEndpoint = `${basePathPrefix}/_smolter`;
    const previousHandler = createRequestHandler({
      entry,
      dataEndpoint: previousEndpoint,
      namespace: 'smolter',
      build: {
        ...build,
        async handleDataRequest(request) {
          const response = await build.handleDataRequest(request);
          const redirect = response.headers.get('X-_vibes-Redirect');
          if (redirect) response.headers.set('X-smolter-Redirect', redirect);
          return response;
        },
      },
    });
    app.use((req, res, next) => {
      if (req.path === previousEndpoint || req.path.endsWith('.__smolter')) {
        return previousHandler(req, res, next);
      }
      next();
    });
    app.use(
      createRequestHandler({ build, entry, dataEndpoint, namespace: '_vibes' }),
    );

    return;
  }

  const { basePath, fallbackFile } = config.mode;
  const html = await readFile(
    path.join(config.staticDir, fallbackFile),
    'utf8',
  );
  const document = html.replace(
    '<html',
    `<html data-debug="${process.env.VITE_DEBUG === 'true'}"`,
  );
  const documentLinks = staticDocumentPreloads(html);
  const sendDocument = (req: Request, res: Response) => {
    sendDocumentPreloads(req, res, documentLinks);
    res.set('Cache-Control', 'no-store');
    res.type('html').send(document);
  };
  app.use((req, res, next) => {
    if (req.path !== basePath) {
      return next();
    }

    return res.redirect(308, `${basePath}/`);
  });
  app.use(
    config.assets.path,
    express.static(config.assets.staticDir, {
      immutable: true,
      maxAge: '1y',
    }),
  );
  app.get([`${basePath}/`, `${basePath}/index.html`], sendDocument);
  app.use(
    basePath,
    express.static(config.staticDir, { maxAge: '1h', index: false }),
  );
  app.get(`${basePath}/*splat`, sendDocument);
}

export async function startServer(config: ServerConfig) {
  const sdk = initTracing(config.serviceName);

  const app = express();
  app.set('trust proxy', 1);
  app.use(createOriginProtectionMiddleware());
  app.use(
    createBodySizeLimitMiddleware({
      maxBytes: resolveBodySizeLimitBytes(config),
    }),
  );
  // Quality 7 costs about the same CPU as the default 4 on SSR documents and keeps more of them in the first round trip.
  app.use(
    compression({
      brotli: { params: { [zlibConstants.BROTLI_PARAM_QUALITY]: 7 } },
    }),
  );
  app.disable('x-powered-by');
  app.use(
    createFrameProtectionMiddleware({
      allowedPath: config.frameAllowedPath,
      fileAllowedPath: config.fileFrameAllowedPath,
    }),
  );
  app.use(
    createMetricsMiddleware({
      operationName: config.operationName,
      serviceName: config.serviceName,
      skipPaths: config.metricsSkipPaths,
    }),
  );
  app.use(
    createTracingMiddleware({
      operationName: config.operationName,
      serviceName: config.serviceName,
      skipPaths: config.metricsSkipPaths,
    }),
  );

  await setupRoutes(app, config);

  const server = app.listen(config.port, () => {
    console.log(`${config.name} server listening on port ${config.port}`);
  });
  server.requestTimeout = 30_000;
  server.headersTimeout = 10_000;

  const metricsServer = !config.dev
    ? (() => {
        startDefaultMetrics();
        return createMetricsApp().listen(config.metricsPort, () => {
          console.log(`Metrics server listening on port ${config.metricsPort}`);
        });
      })()
    : undefined;

  function shutdown() {
    server.close((err) => {
      if (err) {
        console.error(err);
      }
    });

    metricsServer?.close((err) => {
      if (err) {
        console.error(err);
      }
    });

    void (async () => {
      const [err] = await safeWrapAsync(sdk.shutdown());

      if (err) {
        console.error(err);
      }

      process.exit(0);
    })();
  }

  process.once('SIGTERM', shutdown);
  process.once('SIGINT', shutdown);
}
