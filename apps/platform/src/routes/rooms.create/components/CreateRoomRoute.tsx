import { useAppRootData } from '../../../root/clientRootData';
import { CreateRoom } from './CreateRoom';
import { DesktopCreateRoom } from './DesktopCreateRoom';

export function CreateRoomRoute() {
  const rootData = useAppRootData();
  if (rootData?.desktop) return <DesktopCreateRoom />;
  return <CreateRoom />;
}
