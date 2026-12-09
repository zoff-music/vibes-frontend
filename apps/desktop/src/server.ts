import { createReadStream, existsSync, statSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import {
  createServer,
  request as httpRequest,
  type IncomingMessage,
  type Server,
  type ServerResponse,
} from 'node:http';
import { Agent as HttpsAgent, request as httpsRequest } from 'node:https';
import path from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { pathToFileURL } from 'node:url';
import { safeWrap, safeWrapAsync } from '@vibes/shared/wrap';
import { resolveDataTarget, resolveStaticPath } from './paths';

interface ServerBuild {
  default: (request: Request, entry: string) => Promise<Response>;
  handleDataRequest: (request: Request) => Promise<Response>;
  clientAssetBase?: string;
}

interface ManifestEntry {
  file: string;
  isEntry?: boolean;
}

export interface DesktopServerHandle {
  origin: string;
  close: () => Promise<void>;
}

const MIME_TYPES: Record<string, string> = {
  '.avif': 'image/avif',
  '.css': 'text/css; charset=utf-8',
  '.gif': 'image/gif',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

const HOP_BY_HOP_HEADERS = new Set([
  'connection',
  'content-length',
  'host',
  'keep-alive',
  'proxy-connection',
  'te',
  'trailer',
  'transfer-encoding',
  'upgrade',
]);

const DEFAULT_API_TARGET = 'https://zoff.me';

const httpsAgent = new HttpsAgent({
  keepAlive: true,
  maxSockets: 6,
  maxFreeSockets: 2,
  keepAliveMsecs: 15_000,
});

interface CachedAsset {
  servePath: string;
  contentType: string;
  contentEncoding: string | null;
  size: number;
}

const staticAssetCache = new Map<string, CachedAsset>();

function tryServeStatic(
  req: IncomingMessage,
  res: ServerResponse,
  clientDir: string,
  pathname: string,
): boolean {
  if (req.method !== 'GET' && req.method !== 'HEAD') return false;
  if (pathname === '/' || pathname.endsWith('/')) return false;

  const isAsset = pathname.startsWith('/assets/');
  const acceptEncoding = String(req.headers['accept-encoding'] ?? '');
  const encodingKey = acceptEncoding.includes('br')
    ? 'br'
    : acceptEncoding.includes('gzip')
      ? 'gzip'
      : 'plain';
  const cacheKey = isAsset ? `${pathname}:${encodingKey}` : '';
  const cached = cacheKey ? staticAssetCache.get(cacheKey) : undefined;

  let servePath: string;
  let contentType: string;
  let contentEncoding: string | null;
  let size: number;

  if (cached) {
    servePath = cached.servePath;
    contentType = cached.contentType;
    contentEncoding = cached.contentEncoding;
    size = cached.size;
  } else {
    const filePath = resolveStaticPath(clientDir, pathname);
    if (!filePath) return false;

    const [statErr, stats] = safeWrap(() => statSync(filePath));
    if (statErr || !stats || !stats.isFile()) return false;

    const ext = path.extname(filePath).toLowerCase();
    contentType = MIME_TYPES[ext] ?? 'application/octet-stream';
    servePath = filePath;
    contentEncoding = null;
    size = stats.size;

    if (isAsset) {
      if (encodingKey === 'br' && existsSync(`${filePath}.br`)) {
        const [brErr, brStats] = safeWrap(() => statSync(`${filePath}.br`));
        if (!brErr && brStats?.isFile()) {
          servePath = `${filePath}.br`;
          contentEncoding = 'br';
          size = brStats.size;
        }
      } else if (encodingKey === 'gzip' && existsSync(`${filePath}.gz`)) {
        const [gzErr, gzStats] = safeWrap(() => statSync(`${filePath}.gz`));
        if (!gzErr && gzStats?.isFile()) {
          servePath = `${filePath}.gz`;
          contentEncoding = 'gzip';
          size = gzStats.size;
        }
      }
      if (cacheKey) {
        staticAssetCache.set(cacheKey, {
          servePath,
          contentType,
          contentEncoding,
          size,
        });
      }
    }
  }

  res.statusCode = 200;
  res.setHeader('Content-Type', contentType);
  res.setHeader('Content-Length', String(size));
  res.setHeader(
    'Cache-Control',
    pathname === '/_vibes-manifest.json'
      ? 'no-store'
      : isAsset
        ? 'public, max-age=31536000, immutable'
        : 'public, max-age=3600',
  );
  if (contentEncoding) {
    res.setHeader('Content-Encoding', contentEncoding);
    res.setHeader('Vary', 'Accept-Encoding');
  }

  if (req.method === 'HEAD') {
    res.end();
    return true;
  }

  const stream = createReadStream(servePath);
  stream.on('error', () => {
    if (!res.headersSent) res.statusCode = 500;
    res.end();
  });
  stream.pipe(res);

  return true;
}

function proxyApiRequest(
  req: IncomingMessage,
  res: ServerResponse,
  apiTarget: URL,
) {
  const isHttps = apiTarget.protocol === 'https:';
  const upstreamHeaders: Record<string, string | string[]> = {};

  for (const [key, value] of Object.entries(req.headers)) {
    if (!value) continue;
    const lower = key.toLowerCase();
    if (
      lower === 'host' ||
      lower === 'connection' ||
      lower === 'origin' ||
      lower === 'referer'
    ) {
      continue;
    }
    upstreamHeaders[key] = value;
  }

  upstreamHeaders.host = apiTarget.host;
  if (isHttps) {
    upstreamHeaders.origin = apiTarget.origin;
    upstreamHeaders.referer = `${apiTarget.origin}/`;
  }

  const requestFn = isHttps ? httpsRequest : httpRequest;
  const proxyReq = requestFn(
    {
      hostname: apiTarget.hostname,
      port: apiTarget.port || (isHttps ? 443 : 80),
      path: req.url ?? '/api',
      method: req.method ?? 'GET',
      headers: upstreamHeaders,
      ...(isHttps && { agent: httpsAgent }),
    },
    (proxyRes) => {
      const responseHeaders: Record<string, string | string[]> = {};
      for (const [key, value] of Object.entries(proxyRes.headers)) {
        if (!value) continue;
        if (key.toLowerCase() === 'set-cookie') {
          const list = Array.isArray(value) ? value : [value];
          responseHeaders[key] = list.map((cookie) =>
            cookie.replace(/;\s*Secure\b/gi, ''),
          );
          continue;
        }
        responseHeaders[key] = value;
      }

      const contentType = String(proxyRes.headers['content-type'] ?? '');
      const isEventStream = contentType.includes('text/event-stream');

      res.writeHead(proxyRes.statusCode ?? 502, responseHeaders);
      if (isEventStream) {
        res.flushHeaders();
      }

      proxyRes.pipe(res);
      proxyRes.on('error', () => {
        if (!res.writableEnded) res.end();
      });
    },
  );

  proxyReq.on('error', (error) => {
    if (!res.headersSent) {
      res.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(
        JSON.stringify({
          error: 'Upstream API unreachable',
          detail: error.message,
        }),
      );
      return;
    }
    if (!res.writableEnded) res.end();
  });

  // Immediately abort upstream (especially SSE streams) when the webview closes the connection.
  res.on('close', () => {
    if (!res.writableFinished) proxyReq.destroy();
  });

  req.pipe(proxyReq);
}

async function readRequestBody(
  req: IncomingMessage,
): Promise<Uint8Array<ArrayBuffer>> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }

  const combined = Buffer.concat(chunks);
  const copy = new Uint8Array(new ArrayBuffer(combined.byteLength));
  copy.set(combined);

  return copy;
}

async function toWebRequest(
  req: IncomingMessage,
  res: ServerResponse,
  origin: string,
  targetPath: string,
): Promise<Request> {
  const headers = new Headers();
  for (const [name, value] of Object.entries(req.headers)) {
    if (!value) continue;
    headers.set(name, Array.isArray(value) ? value.join(', ') : value);
  }

  const method = req.method ?? 'GET';
  const controller = new AbortController();
  res.once('close', () => {
    if (!res.writableFinished) controller.abort();
  });

  const hasBody = method !== 'GET' && method !== 'HEAD';
  const body = hasBody ? await readRequestBody(req) : undefined;

  return new Request(new URL(targetPath, origin), {
    method,
    headers,
    signal: controller.signal,
    ...(body && { body }),
  });
}

async function sendWebResponse(response: Response, res: ServerResponse) {
  if (res.destroyed || res.writableEnded) {
    await response.body?.cancel();
    return;
  }

  res.statusCode = response.status;
  response.headers.forEach((value, name) => {
    if (name === 'set-cookie' || HOP_BY_HOP_HEADERS.has(name)) return;
    res.setHeader(name, value);
  });

  const cookies = response.headers.getSetCookie();
  if (cookies.length > 0) {
    res.setHeader(
      'set-cookie',
      cookies.map((cookie) => cookie.replace(/;\s*Secure\b/gi, '')),
    );
  }

  if (!response.body) {
    res.end();
    return;
  }

  const source = Readable.fromWeb(
    response.body as Parameters<typeof Readable.fromWeb>[0],
  );
  await safeWrapAsync(pipeline(source, res));
}

export async function startProductionDesktopServer(
  runtimeRoot: string,
  preferredPort: number,
): Promise<DesktopServerHandle | null> {
  const platformDir = path.join(runtimeRoot, 'platform');
  const clientDir = path.join(platformDir, 'client');
  const serverEntry = path.join(platformDir, 'server/index.js');
  const manifestPath = path.join(clientDir, '.vite/manifest.json');

  if (!existsSync(serverEntry) || !existsSync(manifestPath)) {
    return null;
  }

  process.env.NODE_ENV = 'production';
  process.env.ZOFF_DESKTOP = 'true';
  process.env.CRITICAL_CSS = 'false';

  const [manifestErr, manifestText] = await safeWrapAsync(
    readFile(manifestPath, 'utf8'),
  );
  if (manifestErr || !manifestText) return null;

  const [parseErr, manifest] = safeWrap(
    () => JSON.parse(manifestText) as Record<string, ManifestEntry>,
  );
  if (parseErr || !manifest) return null;

  const clientEntry = Object.values(manifest).find((item) => item.isEntry);
  if (!clientEntry) return null;

  const [buildErr, imported] = await safeWrapAsync(
    import(pathToFileURL(serverEntry).href) as Promise<ServerBuild>,
  );
  if (buildErr || !imported) return null;

  const assetBase = (imported.clientAssetBase || '/').replace(/\/$/, '');
  const entryUrl = `${assetBase}/${clientEntry.file}`;
  const apiTarget = new URL(
    process.env.VITE_API_PROXY_TARGET || DEFAULT_API_TARGET,
  );

  let serverOrigin = `http://localhost:${preferredPort}`;

  const httpServer: Server = createServer((req, res) => {
    const rawUrl = req.url ?? '/';
    const [urlErr, parsedUrl] = safeWrap(() => new URL(rawUrl, serverOrigin));
    if (urlErr || !parsedUrl) {
      res.writeHead(400).end('Bad request');
      return;
    }

    if (
      parsedUrl.pathname === '/api' ||
      parsedUrl.pathname.startsWith('/api/')
    ) {
      proxyApiRequest(req, res, apiTarget);
      return;
    }

    if (tryServeStatic(req, res, clientDir, parsedUrl.pathname)) {
      return;
    }

    void (async () => {
      const dataTarget = resolveDataTarget(parsedUrl);
      const isDataRequest = dataTarget !== undefined;
      if (isDataRequest) {
        res.setHeader('Cache-Control', 'private, no-store');
      } else {
        res.setHeader(
          'Cache-Control',
          req.headers.cookie ? 'private, no-cache' : 'no-cache',
        );
      }

      const [reqErr, webReq] = await safeWrapAsync(
        toWebRequest(
          req,
          res,
          serverOrigin,
          dataTarget ?? `${parsedUrl.pathname}${parsedUrl.search}`,
        ),
      );
      if (reqErr || !webReq) {
        if (!res.headersSent) res.writeHead(400).end('Bad request');
        return;
      }

      const [renderErr, response] = await safeWrapAsync(
        isDataRequest
          ? imported.handleDataRequest(webReq)
          : imported.default(webReq, entryUrl),
      );
      if (renderErr || !response) {
        if (!res.headersSent) {
          res.writeHead(500).end('Internal server error');
        }
        return;
      }

      await sendWebResponse(response, res);
    })();
  });

  httpServer.requestTimeout = 30_000;
  httpServer.headersTimeout = 10_000;
  httpServer.keepAliveTimeout = 60_000;

  const listen = (port: number) =>
    new Promise<number>((resolve, reject) => {
      const onError = (error: Error) => {
        httpServer.off('listening', onListening);
        reject(error);
      };
      const onListening = () => {
        httpServer.off('error', onError);
        const address = httpServer.address();
        if (address && typeof address === 'object') {
          resolve(address.port);
          return;
        }
        resolve(port);
      };
      httpServer.once('error', onError);
      httpServer.once('listening', onListening);
      httpServer.listen(port, '127.0.0.1');
    });

  const [preferredErr, boundPort] = await safeWrapAsync(listen(preferredPort));
  let finalPort = boundPort;
  if (preferredErr || !finalPort) {
    const [ephemeralErr, fallbackPort] = await safeWrapAsync(listen(0));
    if (ephemeralErr || !fallbackPort) return null;
    finalPort = fallbackPort;
  }

  // Bound to loopback only, but addressed as localhost: YouTube rejects
  // embeds whose referrer is an IP origin.
  serverOrigin = `http://localhost:${finalPort}`;

  return {
    origin: serverOrigin,
    close: () =>
      new Promise<void>((resolve) => {
        httpServer.closeAllConnections();
        httpServer.close(() => resolve());
      }),
  };
}
