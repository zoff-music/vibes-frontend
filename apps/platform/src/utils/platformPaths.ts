import type { AppRoute } from '@kasperrt/smolter/preact';

const configuredPath =
  typeof document === 'undefined'
    ? process.env.EMBED_BASE_PATH
    : document.documentElement.dataset.embedBase;

export const embedBasePath = `/${configuredPath?.replace(/^\/+|\/+$/g, '') || 'embed'}`;

export function isEmbedPath(pathname: string) {
  return pathname === embedBasePath || pathname.startsWith(`${embedBasePath}/`);
}

export function isRemotePath(pathname: string) {
  return pathname === '/remotes' || pathname.startsWith('/remotes/');
}

export function isRemoteDeviceSettings(pathname: string) {
  return /^\/remotes\/[^/]+\/settings\/device\/?$/.test(pathname);
}

// The server supplies the optional mount point in the document. Keep one
// discovered route and the same loader, actions and lazy chunk on both sides.
export function platformRoutes(routes: AppRoute[]) {
  if (embedBasePath === '/embed') return routes;

  return routes.map((route) =>
    route.path === '/embed/*'
      ? { ...route, path: `${embedBasePath}/*` }
      : route,
  );
}
