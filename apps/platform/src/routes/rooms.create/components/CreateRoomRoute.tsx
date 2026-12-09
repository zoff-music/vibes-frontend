import { useRouteLoaderData } from '@kasperrt/smolter/preact';
import type { RootLoaderData } from '../../../root/loader';
import { CreateRoom } from './CreateRoom';
import { DesktopCreateRoom } from './DesktopCreateRoom';

export function CreateRoomRoute() {
  const rootData = useRouteLoaderData<RootLoaderData>('root');
  if (rootData?.desktop) return <DesktopCreateRoom />;
  return <CreateRoom />;
}
