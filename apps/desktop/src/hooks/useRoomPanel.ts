import { parseRoomPanel } from '@vibes/ui/shared';
import { useRoomPanels } from '@vibes/ui/web';
import { navigate } from '../utils/navigation';
import { useWindowLocation } from './useWindowLocation';

function replace(href: string) {
  navigate(href, { replace: true });
}

export function useRoomPanel(roomId: string, minimized = false) {
  const url = useWindowLocation();
  const path = minimized ? '' : url.pathname.split('/').slice(2).join('/');
  return useRoomPanels(
    roomId,
    path,
    url.href,
    parseRoomPanel(path) ?? '',
    replace,
    minimized,
  );
}
