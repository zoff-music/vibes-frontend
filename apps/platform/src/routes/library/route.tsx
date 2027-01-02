import { useLoaderData } from '@kasperrt/smolter/preact';
import { RoomLibrary } from '../../components/desktop/RoomLibrary';

export { RoomLibrarySkeleton as HydrateFallback } from '../../components/desktop/RoomLibrary';

import type { loader } from './loader';

export { clientLoader } from './clientLoader';
export { loader } from './loader';
export { meta } from './meta';
export default function LibraryRoute() {
  const data = useLoaderData<typeof loader>();
  return <RoomLibrary {...data} />;
}
