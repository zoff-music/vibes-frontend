import { useDesktopUpdate } from '../../hooks/useDesktopUpdate';
import {
  type DesktopUpdateState,
  desktopBridge,
} from '../../utils/desktopBridge';
import { FormRow, FormSection, PushButton } from './controls';

const buttonLabels: Record<DesktopUpdateState['status'], string> = {
  idle: 'Check for Updates',
  checking: 'Checking…',
  available: 'Update & Restart',
  downloading: 'Downloading…',
  installing: 'Restarting…',
  error: 'Check for Updates',
  disabled: 'Check for Updates',
};

const busyStatuses = new Set<DesktopUpdateState['status']>([
  'checking',
  'downloading',
  'installing',
  'disabled',
]);

/** Available: one click downloads, installs and restarts. Otherwise check again. */
function runUpdateAction(state: DesktopUpdateState) {
  const bridge = desktopBridge();
  if (!bridge || busyStatuses.has(state.status)) return;
  if (state.status === 'available') void bridge.installUpdate();
  else void bridge.checkUpdate();
}

export function DesktopUpdateSettings() {
  const state = useDesktopUpdate();
  if (!state) return null;
  return (
    <FormSection
      id="setting-about-updates"
      title="Software Update"
      footer="Zoff checks for updates automatically. Updating downloads the signed release, installs it and restarts Zoff."
    >
      <FormRow
        label={state.version ? `Zoff ${state.version}` : 'Stable releases'}
        description={state.message}
      >
        <PushButton
          disabled={busyStatuses.has(state.status)}
          onClick={() => runUpdateAction(state)}
        >
          {buttonLabels[state.status]}
        </PushButton>
      </FormRow>
      {state.status === 'downloading' && (
        <div className="px-4 pb-3">
          <progress
            aria-label="Update download"
            max={100}
            {...(state.progress !== null && { value: state.progress })}
            className="accent-primary h-2 w-full"
          />
        </div>
      )}
      {state.notes && (
        <details className="text-theme-muted text-ui px-4 pb-3">
          <summary className="focus-visible:outline-primary cursor-pointer rounded py-2">
            What’s New
          </summary>
          <p className="leading-relaxed whitespace-pre-wrap">{state.notes}</p>
        </details>
      )}
    </FormSection>
  );
}

const noticeLabels: Partial<Record<DesktopUpdateState['status'], string>> = {
  available: 'Update Available',
  downloading: 'Downloading Update…',
  installing: 'Restarting…',
};

/** Sidebar prompt for a newer release; clicking it updates and restarts. */
export function DesktopUpdateNotice() {
  const state = useDesktopUpdate();
  const label = state && noticeLabels[state.status];
  if (!state || !label) return null;
  const working = state.status !== 'available';
  const progress =
    state.status === 'downloading' && state.progress !== null
      ? ` · ${state.progress}%`
      : '';
  return (
    <button
      type="button"
      disabled={working}
      onClick={() => runUpdateAction(state)}
      className="text-primary-dark dark:text-primary-light hover:bg-theme-hover focus-visible:outline-primary text-ui mb-1 flex w-full flex-col rounded-lg px-3 py-2 text-left font-medium disabled:cursor-default disabled:opacity-70"
    >
      <span>{label}</span>
      <span className="text-theme-muted text-caption font-normal">
        Zoff {state.version}
        {progress}
        {state.status === 'available' && ' · Click to update and restart'}
      </span>
    </button>
  );
}
