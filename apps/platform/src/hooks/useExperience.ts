import { useURLLocation as useLocation } from '@kasperrt/smolter/preact';
import { watchNavigation } from '../seo/productNavigation';

export function useExperience() {
  const { pathname, search } = useLocation();
  const path =
    pathname.replace(/\/settings\/device\/?$/, '').replace(/\/+$/, '') || '/';

  // Home covers both; `?type=watch` only preselects watch for new rooms.
  const watch =
    watchNavigation.some((page) => path === `/discovery/${page.slug}`) ||
    new URLSearchParams(search).get('type') === 'watch';

  return watch ? 'WATCH' : 'MUSIC';
}
