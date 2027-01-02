import { safeWrap } from '@vibes/shared';

const changed = 'zoff-location';

export function navigate(href: string, options: { replace?: boolean } = {}) {
  const [error, url] = safeWrap(() => new URL(href, window.location.href));
  if (
    error ||
    !url ||
    url.origin !== window.location.origin ||
    url.href === window.location.href
  )
    return;
  if (options.replace) history.replaceState(null, '', url);
  else history.pushState(null, '', url);
  window.dispatchEvent(new Event(changed));
}

export function listenForNavigation(update: () => void) {
  window.addEventListener('popstate', update);
  window.addEventListener('hashchange', update);
  window.addEventListener(changed, update);
  return () => {
    window.removeEventListener('popstate', update);
    window.removeEventListener('hashchange', update);
    window.removeEventListener(changed, update);
  };
}

// Leave downloads, external links and modified clicks to the host.
export function openLocalLink(event: MouseEvent) {
  if (
    event.defaultPrevented ||
    event.button !== 0 ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey ||
    event.metaKey
  )
    return;
  const link =
    event.target instanceof Element ? event.target.closest('a[href]') : null;
  if (
    !(link instanceof HTMLAnchorElement) ||
    link.hasAttribute('download') ||
    (link.target && link.target !== '_self') ||
    link.origin !== window.location.origin
  )
    return;
  if (
    link.hash &&
    link.pathname === location.pathname &&
    link.search === location.search
  )
    return;
  event.preventDefault();
  navigate(link.href, { replace: link.hasAttribute('data-replace') });
}

export function windowPath(pathname: string) {
  return pathname.replace(/\/+$/, '') || '/library';
}

export function currentRoomId(pathname: string) {
  const path = windowPath(pathname);
  if (path === '/library' || path === '/rooms/create') return null;
  const first = path.split('/')[1];
  if (!first) return null;
  const [, id] = safeWrap(() => decodeURIComponent(first));
  return id || null;
}
