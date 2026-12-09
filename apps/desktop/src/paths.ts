import path from 'node:path';
import { safeWrap } from '@vibes/shared/wrap';

const DATA_ENDPOINT = '/_vibes';
const DATA_SUFFIX = '.__vibes';

/** Maps a Smolter data request to the same-origin route it loads. */
export function resolveDataTarget(url: URL): string | undefined {
  if (url.pathname === DATA_ENDPOINT) {
    const target = url.searchParams.get('url');
    if (!target?.startsWith('/') || target.startsWith('//')) {
      return undefined;
    }

    return target;
  }

  if (url.pathname.endsWith(DATA_SUFFIX)) {
    return `${url.pathname.slice(0, -DATA_SUFFIX.length)}${url.search}`;
  }

  return undefined;
}

/** Resolves a request path inside the client build, rejecting traversal. */
export function resolveStaticPath(
  clientDir: string,
  pathname: string,
): string | null {
  const [decodeErr, decoded] = safeWrap(() => decodeURIComponent(pathname));
  if (decodeErr || !decoded || decoded.includes('\0')) return null;

  const normalized = path.posix.normalize(decoded);
  if (!normalized.startsWith('/') || normalized.includes('..')) return null;

  const fullPath = path.join(clientDir, normalized);
  if (!fullPath.startsWith(`${clientDir}${path.sep}`)) return null;

  return fullPath;
}
