import type { RemoteStatusV2 } from '@vibes/models';
import { showToast, useRoomStore } from '@vibes/shared';
import { type RemoteResult, useRemotePlayer } from '@vibes/ui/web';
import { type ComponentChildren, createContext } from 'preact';
import {
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'preact/hooks';
import { useWindowLocation } from '../hooks/useWindowLocation';
import {
  disableRemote,
  enableRemote,
  readRemote,
  reportRemote,
} from '../requests/remote';
import { useDesktopUiStore } from '../stores/desktopUiStore';
import { navigate } from '../utils/navigation';

function openRoom(id: string) {
  if (useRoomStore.getState().room?.id !== id)
    showToast(`Your remote opened ${id}`, 'info');
  navigate(`/${encodeURIComponent(id)}`);
}

function setPartyMode(enabled: boolean) {
  const url = new URL(location.href);
  if (enabled) url.searchParams.set('view', 'party');
  else url.searchParams.delete('view');
  navigate(url.href, { replace: true });
}

function useDesktopRemote(floating: boolean) {
  const [initialRemote, setInitialRemote] = useState<RemoteStatusV2>();
  const [result, setResult] = useState<RemoteResult>();
  const [busy, setBusy] = useState(false);
  const command = useRef<AbortController | null>(null);
  const reporting = useRef<AbortController | null>(null);
  const floatingOpen = useDesktopUiStore((state) =>
    Boolean(state.floatingRoom),
  );
  const partyMode = useWindowLocation().searchParams.get('view') === 'party';
  const report = useCallback((id: string, room: string, party: boolean) => {
    reporting.current?.abort();
    const controller = new AbortController();
    reporting.current = controller;
    return reportRemote(id, room, party, controller.signal);
  }, []);
  const player = useRemotePlayer({
    initialRemote,
    result,
    partyMode,
    reportIdle: !floating && !floatingOpen,
    report,
    ...(!floating && { openRoom }),
    setPartyMode,
  });
  useEffect(() => {
    const controller = new AbortController();
    void readRemote(controller.signal).then((remote) => {
      if (!controller.signal.aborted && remote) setInitialRemote(remote);
    });
    return () => {
      controller.abort();
      command.current?.abort();
      reporting.current?.abort();
    };
  }, []);
  async function change(enable: boolean) {
    if (busy || (!enable && !player.remote.id)) return;
    const controller = new AbortController();
    command.current = controller;
    setBusy(true);
    const reply = enable
      ? await enableRemote(player.machineRoomId, partyMode, controller.signal)
      : await disableRemote(player.remote.id, controller.signal);
    if (controller.signal.aborted) return;
    setResult(reply);
    setBusy(false);
  }
  return {
    ...player,
    busy,
    enableRemote: () => void change(true),
    disableRemote: () => void change(false),
  };
}

const RemoteControlContext = createContext<ReturnType<
  typeof useDesktopRemote
> | null>(null);

interface RemoteControlProviderProps {
  children: ComponentChildren;
  floating: boolean;
}

export function RemoteControlProvider({
  children,
  floating,
}: RemoteControlProviderProps) {
  const player = useDesktopRemote(floating);
  return (
    <RemoteControlContext.Provider value={player}>
      {children}
    </RemoteControlContext.Provider>
  );
}

export function useRemoteControl() {
  const player = useContext(RemoteControlContext);
  if (!player) throw new Error('Missing remote control provider');
  return player;
}
