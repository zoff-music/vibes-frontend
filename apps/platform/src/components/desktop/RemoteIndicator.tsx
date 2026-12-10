import { useNavigate } from '@kasperrt/smolter/preact';
import { classNames } from '@vibes/shared';
import { RemoteIcon } from '@vibes/ui/web';
import { useDesktopUiStore } from '../../stores/desktopUiStore';
import {
  isOnCurrentRoomPath,
  settingsTarget,
} from '../../utils/desktopSettings';
import { useRemoteControl } from '../remote/RemoteControlProvider';
import { focusRing } from './desktopStyles';

/**
 * Toolbar badge shown while a paired remote can control this Mac. It pulses
 * whenever the remote sends a command and opens Settings › Remote Control.
 */
export function RemoteIndicator() {
  const navigate = useNavigate();
  const { remote, lastControlAt } = useRemoteControl();
  if (!remote.enabled || !remote.paired) return null;

  const openRemoteSettings = () => {
    if (isOnCurrentRoomPath(window.location.pathname)) {
      void navigate(settingsTarget('remote'), { preventScrollReset: true });
      return;
    }
    useDesktopUiStore.getState().openSettings('remote');
  };

  return (
    <button
      type="button"
      onClick={openRemoteSettings}
      title="A paired remote is controlling Zoff. Click to manage it."
      aria-label="Remote connected. Manage remote control."
      className={classNames(
        'border-secondary/40 bg-secondary/10 inline-flex h-7 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium text-cyan-800 transition-colors hover:bg-secondary/20 dark:text-secondary',
        focusRing,
      )}
    >
      <span className="relative inline-flex size-3.5 shrink-0 items-center justify-center">
        <RemoteIcon className="size-3.5" />
        <span
          key={lastControlAt}
          aria-hidden="true"
          className={classNames(
            'absolute -top-0.5 -right-0.5 size-1.5 rounded-full bg-current',
            lastControlAt > 0 && 'desktop-remote-ping',
          )}
        />
      </span>
      <span>Remote</span>
    </button>
  );
}
