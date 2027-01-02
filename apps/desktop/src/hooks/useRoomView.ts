import type { RoomSessionData } from '@vibes/models';
import { useLiveRoom } from '@vibes/ui/web/room';
import { useCallback } from 'preact/hooks';
import { useRemoteControl } from '../components/RemoteControlProvider';
import { navigate } from '../utils/navigation';
import { useRoomCommand } from './useRoomCommand';
import { useRoomPanel } from './useRoomPanel';
import { useWindowLocation } from './useWindowLocation';

export function useRoomView(
  session: RoomSessionData,
  minimized: boolean,
  refresh: () => void,
) {
  const id = session.room.id;
  const location = useWindowLocation();
  const panels = useRoomPanel(id, minimized);
  const adminCommand = useRoomCommand(id);
  const { setMachineRoomId } = useRemoteControl();
  const setPartyScreen = useCallback(
    (open: boolean) => {
      const url = new URL(location);
      if (open) {
        url.pathname = `/${encodeURIComponent(id)}`;
        url.searchParams.set('view', 'party');
      } else url.searchParams.delete('view');
      navigate(url.href, { replace: true });
    },
    [location, id],
  );
  return useLiveRoom({
    session,
    minimized,
    panels,
    adminCommand,
    setMachineRoomId,
    refresh,
    isPartyScreen: !minimized && location.searchParams.get('view') === 'party',
    setPartyScreen,
  });
}
