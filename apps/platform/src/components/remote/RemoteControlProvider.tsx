import {
  useFetcher,
  useURLLocation as useLocation,
  useNavigate,
  useParams,
} from '@kasperrt/smolter/preact';
import type { RemoteStatusV2 } from '@vibes/models';
import { classNames } from '@vibes/shared';
import type { RemoteResult } from '@vibes/ui/web';
import {
  IconLinkButton,
  LinkButton,
  RemoteIcon,
  Tooltip,
  useRemotePlayer,
} from '@vibes/ui/web';
import { AnimatePresence } from 'framer-motion';
import {
  createContext,
  lazy,
  type ReactNode,
  Suspense,
  useCallback,
  useContext,
  useMemo,
} from 'preact/compat';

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
  const controlFetcher = useFetcher<RemoteResult>();
  const reportFetcher = useFetcher<RemoteResult>();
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
  const report = useCallback(
    (remoteId: string, roomId: string, partyMode: boolean) =>
      reportFetcher.submit(
        { intent: 'update', remoteId, roomId, partyMode: String(partyMode) },
        { method: 'post', action: '/resources/remotes' },
      ),
    [reportFetcher.submit],
  );
  const { machineRoomId, setMachineRoomId, remote, pairing } = useRemotePlayer({
    initialRemote,
    result: controlFetcher.data,
    partyMode: panelUrl.searchParams.get('view') === 'party',
    reportIdle: true,
    report,
    openRoom: (id) => navigate(`/${encodeURIComponent(id)}`),
    setPartyMode: (enabled) => {
      const search = new URLSearchParams(location.search);
      if (enabled) search.set('view', 'party');
      else search.delete('view');
      navigate(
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

  const value = useMemo(
    () => ({ remoteHref: remotePath, setMachineRoomId }),
    [remotePath, setMachineRoomId],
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
