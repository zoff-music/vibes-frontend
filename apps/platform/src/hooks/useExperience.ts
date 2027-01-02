import { useURLLocation as useLocation } from '@kasperrt/smolter/preact';
import { watchNavigation } from '../seo/productNavigation';
import { discoveryRoomType } from '../utils/roomDiscovery';

export function useExperience() {
  const { pathname, search } = useLocation();
  const path =
    pathname.replace(/\/settings\/device\/?$/, '').replace(/\/+$/, '') || '/';

  // Home covers both; `?type=watch` only preselects watch for new rooms.
  if (watchNavigation.some((page) => path === `/discovery/${page.slug}`))
    return 'WATCH';
  return discoveryRoomType(new URLSearchParams(search));
}
