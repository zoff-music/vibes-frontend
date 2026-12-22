import { deviceSettingsBase } from './homePanel';

interface NavigationPage {
  url: string;
  path?: string;
  params: Record<string, string>;
}

/** Keep scene changes, panel navigation, filters and hash jumps local. */
export function shouldTransitionPage(
  previous: NavigationPage,
  next: NavigationPage,
) {
  const previousPath = new URL(previous.url).pathname;
  const nextPath = new URL(next.url).pathname;
  const from = deviceSettingsBase(previousPath) ?? previousPath;
  const to = deviceSettingsBase(nextPath) ?? nextPath;
  if (from === to) return false;
  // Panels in the same room retain the live provider and focused inputs.
  if (
    previous.path === '/:id/*' &&
    next.path === '/:id/*' &&
    from.split('/')[1] === to.split('/')[1]
  )
    return false;
  return true;
}
