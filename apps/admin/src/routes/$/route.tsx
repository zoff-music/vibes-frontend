import { NotFoundView } from '@vibes/ui/web';

export { notFoundMeta as meta } from './meta';

export default function NotFound() {
  return <NotFoundView />;
}

export { pageViewTransition as viewTransition } from '@vibes/ui/web/smolter';
export { loader } from './loader';
