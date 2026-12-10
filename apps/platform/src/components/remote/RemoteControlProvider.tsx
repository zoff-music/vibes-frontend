import {
  useFetcher,
  useURLLocation as useLocation,
  useNavigate,
  useParams,
} from '@kasperrt/smolter/preact';
import { useRemoteEvents } from '@vibes/api';
import type {
  RemoteEventV2,
  RemotePairingV2,
  RemoteStatusV2,
} from '@vibes/models';
import {
  classNames,
  showToast,
  usePlaybackStore,
  useRoomStore,
} from '@vibes/shared';
import { IconLinkButton, LinkButton, RemoteIcon, Tooltip } from '@vibes/ui/web';
import { AnimatePresence } from 'framer-motion';
import {
  createContext,
  lazy,
  type ReactNode,
  Suspense,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'preact/compat';
import { useAppRootData } from '../../root/clientRootData';
import type { RemoteControlActionData } from '../../routes/resources.remotes/clientAction';
import { useDesktopUiStore } from '../../stores/desktopUiStore';
import { subscribeRemoteReports } from '../../utils/remoteReporting';
import { createEmptyRemoteStatus } from '../../utils/remoteStatus';

interface RemoteRoomUpdate {
  origin: string;
  roomId: string;
}

const loadRemoteControlDialog = () => import('./RemoteControlDialog');

const LazyRemoteControlDialog = lazy(async () => {
  const module = await loadRemoteControlDialog();

  return {
    default: module.RemoteControlDialog,
  };
});

interface RemoteControlContextValue {
  remoteHref: string;
  setMachineRoomId: (roomId: string) => void;
  remote: RemoteStatusV2;
  pairing: RemotePairingV2 | null;
  /** True while enabling, re-pairing or disabling is in flight. */
  busy: boolean;
  /** Time of the latest command from a paired remote, 0 before the first. */
  lastControlAt: number;
  /** Turns remote control on, or replaces the pairing code when it is on. */
  enableRemote: () => void;
  disableRemote: () => void;
}

const RemoteControlContext = createContext<RemoteControlContextValue | null>(
  null,
);

interface Props {
  children: ReactNode;
  initialRemote?: RemoteStatusV2;
}

export function RemoteControlProvider({ children, initialRemote }: Props) {
  const navigate = useNavigate();
  const location = useLocation();
  const params = useParams();
  const controlFetcher = useFetcher<RemoteControlActionData>();
  const reportFetcher = useFetcher<RemoteControlActionData>();
  const roomId = params.id;
  const chatOpen =
    params['*'] === 'chat' || Boolean(params['*']?.startsWith('chat/'));
  const peopleOpen =
    params['*'] === 'people' || Boolean(params['*']?.startsWith('people/'));
  const isOpen =
    Boolean(roomId) &&
    (params['*'] === 'remote' ||
      params['*'] === 'chat/remote' ||
      params['*'] === 'people/remote');
  const panelUrl = new URL(
    typeof window === 'undefined' ? location.href : window.location.href,
  );
  const panelSuffix = `${panelUrl.search}${panelUrl.hash}`;
  const viewPath = chatOpen ? '/chat' : peopleOpen ? '/people' : '';
  const roomPath = `/${encodeURIComponent(roomId ?? '')}${viewPath}`;
  const remotePath = `${roomPath}/remote${panelSuffix}`;
  const [machineRoomId, setMachineRoomId] = useState('');
  const partyMode =
    Boolean(machineRoomId) &&
    new URLSearchParams(location.search).get('view') === 'party';
  const currentPlaylistItemId = usePlaybackStore(
    (state) => state.currentPlaylistItem?.id ?? '',
  );
  const roomMode = useRoomStore((state) => state.room?.mode);
  const applyRemotePlayback = usePlaybackStore(
    (state) => state.applyRemotePlayback,
  );
  const [remote, setRemote] = useState<RemoteStatusV2>(
    initialRemote ?? createEmptyRemoteStatus,
  );
  const [pairing, setPairing] = useState<RemotePairingV2 | null>(null);
  const [lastControlAt, setLastControlAt] = useState(0);
  const rootData = useAppRootData();
  const floatingWindow = Boolean(rootData?.floating);
  // Desktop runs a main and a floating window. Only the window holding the
  // room reports to the remote; the main window reports "no room" only when
  // nothing is playing in the floating player.
  const floatingRoomOpen = useDesktopUiStore((state) =>
    Boolean(state.floatingRoom),
  );
  const reports = machineRoomId
    ? true
    : !floatingWindow && !(rootData?.desktop && floatingRoomOpen);

  // The desktop shell learns the remote status after its first render; take
  // it unless this session already changed the remote.
  useEffect(() => {
    if (!initialRemote) return;
    setRemote((current) =>
      current.id || current.enabled ? current : initialRemote,
    );
  }, [initialRemote]);

  useEffect(() => {
    if (!remote.enabled || !remote.id || !reports) return;

    return subscribeRemoteReports(() =>
      reportFetcher.submit(
        {
          intent: 'update',
          remoteId: remote.id,
          roomId: machineRoomId,
          partyMode: String(partyMode),
        },
        { method: 'post', action: '/resources/remotes' },
      ),
    );
  }, [
    remote.enabled,
    remote.id,
    reports,
    machineRoomId,
    partyMode,
    reportFetcher.submit,
  ]);

  useEffect(() => {
    if (controlFetcher.state !== 'idle' || !controlFetcher.data) return;

    if (controlFetcher.data.error) {
      showToast(controlFetcher.data.error, 'error');

      return;
    }

    if (
      controlFetcher.data.intent === 'enable' &&
      controlFetcher.data.pairing
    ) {
      const nextPairing = controlFetcher.data.pairing;
      setPairing(nextPairing);
      setRemote({
        currentRoomId: nextPairing.currentRoomId,
        currentPlaylistItemId: nextPairing.currentPlaylistItemId,
        enabled: true,
        id: nextPairing.id,
        online: true,
        paired: false,
        partyMode: nextPairing.partyMode,
        playbackIsPlaying: nextPairing.playbackIsPlaying,
        playbackObservedAt: nextPairing.playbackObservedAt,
        playbackPositionMs: nextPairing.playbackPositionMs,
      });

      return;
    }

    if (controlFetcher.data.intent === 'delete') {
      setPairing(null);
      setRemote(createEmptyRemoteStatus());
      showToast('Remote control disabled', 'success');
    }
  }, [controlFetcher.data, controlFetcher.state]);

  const handleRemoteRoomUpdate = useCallback(
    (event: RemoteRoomUpdate) => {
      // The main window follows room changes; the floating window closes
      // once the main window opens the new room.
      if (event.origin !== 'controller' || !event.roomId || floatingWindow) {
        return;
      }

      setLastControlAt(Date.now());
      if (rootData?.desktop && event.roomId !== machineRoomId) {
        showToast(`Your remote opened ${event.roomId}`, 'info');
      }
      navigate(`/${encodeURIComponent(event.roomId)}`, {});
    },
    [navigate, floatingWindow, rootData?.desktop, machineRoomId],
  );

  const handleRemoteStateUpdate = useCallback(
    (event: RemoteEventV2) => {
      setRemote((current) => ({
        ...current,
        currentRoomId: event.roomId,
        currentPlaylistItemId: event.currentPlaylistItemId,
        online: event.online,
        paired: event.paired,
        playbackIsPlaying: event.playbackIsPlaying,
        playbackObservedAt: event.playbackObservedAt,
        partyMode: event.partyMode,
        playbackPositionMs: event.playbackPositionMs,
      }));

      if (event.paired) {
        setPairing((current) => {
          if (current) {
            showToast('Remote paired successfully', 'success');
          }

          return null;
        });
      }

      if (
        event.origin !== 'controller' ||
        event.roomId !== machineRoomId ||
        !roomMode
      ) {
        return;
      }

      setLastControlAt(Date.now());

      if (
        !event.currentPlaylistItemId ||
        event.currentPlaylistItemId === currentPlaylistItemId
      ) {
        applyRemotePlayback(
          event.playbackIsPlaying,
          event.playbackPositionMs,
          roomMode,
        );
      }
    },
    [currentPlaylistItemId, machineRoomId, roomMode, applyRemotePlayback],
  );

  useRemoteEvents({
    remoteId: remote.enabled ? remote.id : undefined,
    onRoomUpdate: handleRemoteRoomUpdate,
    onStateUpdate: handleRemoteStateUpdate,
    onPresentationUpdate: (event) => {
      if (
        event.origin !== 'controller' ||
        !machineRoomId ||
        event.roomId !== machineRoomId
      )
        return;

      const search = new URLSearchParams(location.search);

      if (event.partyMode) search.set('view', 'party');
      else search.delete('view');

      void navigate(
        {
          pathname: location.pathname,
          search: search.toString(),
          hash: location.hash,
        },
        { replace: true, preventScrollReset: true },
      );
    },
  });

  const closeRemoteControl = useCallback(() => {
    if (roomId) {
      void navigate(`${roomPath}${panelSuffix}`, {
        replace: true,
        preventScrollReset: true,
      });
      return;
    }
  }, [roomId, roomPath, navigate, panelSuffix]);

  const enableRemote = useCallback(() => {
    void controlFetcher.submit(
      { intent: 'enable', roomId: roomId ?? machineRoomId },
      { method: 'post', action: '/resources/remotes' },
    );
  }, [controlFetcher.submit, roomId, machineRoomId]);

  const disableRemote = useCallback(() => {
    if (!remote.id) return;
    void controlFetcher.submit(
      { intent: 'delete', remoteId: remote.id },
      { method: 'post', action: '/resources/remotes' },
    );
  }, [controlFetcher.submit, remote.id]);

  const busy = controlFetcher.state !== 'idle';

  const value = useMemo(
    () => ({
      remoteHref: remotePath,
      setMachineRoomId,
      remote,
      pairing,
      busy,
      lastControlAt,
      enableRemote,
      disableRemote,
    }),
    [
      remotePath,
      remote,
      pairing,
      busy,
      lastControlAt,
      enableRemote,
      disableRemote,
    ],
  );

  return (
    <RemoteControlContext.Provider value={value}>
      {children}

      <AnimatePresence>
        {isOpen && (
          <Suspense
            fallback={
              <p role="status" className="sr-only">
                Loading remote controls...
              </p>
            }
          >
            <LazyRemoteControlDialog
              controlFetcher={controlFetcher}
              remote={remote}
              pairing={pairing}
              machineRoomId={roomId ?? machineRoomId}
              isOpen={isOpen}
              closeRemoteControl={closeRemoteControl}
            />
          </Suspense>
        )}
      </AnimatePresence>
    </RemoteControlContext.Provider>
  );
}

export function useRemoteControl() {
  const context = useContext(RemoteControlContext);

  if (!context) {
    throw new Error(
      'useRemoteControl must be used within RemoteControlProvider',
    );
  }

  return context;
}

interface RemoteControlButtonProps {
  className?: string;
  showLabel?: boolean;
  variant?: 'tertiary' | 'ghost';
}

export function RemoteControlButton({
  className,
  showLabel = false,
  variant = 'tertiary',
}: RemoteControlButtonProps) {
  const { remoteHref } = useRemoteControl();
  const Control = showLabel ? LinkButton : IconLinkButton;
  const tooltipClassName = classNames(
    showLabel ? 'flex w-full' : 'inline-flex',
  );

  return (
    <Tooltip
      align="end"
      className={tooltipClassName}
      content="Remote control"
      side="bottom"
    >
      <Control
        to={remoteHref}
        replace
        preventScrollReset
        prefetch="intent"
        prefetchData
        variant={variant}
        {...(className && { className })}
        aria-label="Remote control"
      >
        <RemoteIcon className="h-5 w-5" />
        {showLabel && 'Remote control'}
      </Control>
    </Tooltip>
  );
}
