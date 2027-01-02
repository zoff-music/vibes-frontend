import {
  useNavigate,
  useParams,
  useURLLocation,
} from '@kasperrt/smolter/preact';
import { useRoomPanels } from '@vibes/ui/web';
import { useCallback } from 'preact/hooks';
import { roomPanel } from '../utils/roomPanel';

export function useRoomPanel(roomId?: string, minimized = false) {
  const params = useParams();
  const location = useURLLocation();
  const navigate = useNavigate();
  const panel = minimized ? '' : roomPanel(params['*']);
  const replace = useCallback(
    (url: string) => navigate(url, { replace: true, preventScrollReset: true }),
    [navigate],
  );
  return useRoomPanels(
    roomId ?? params.id ?? '',
    params['*'] ?? '',
    location.href,
    panel,
    replace,
    minimized,
  );
}
