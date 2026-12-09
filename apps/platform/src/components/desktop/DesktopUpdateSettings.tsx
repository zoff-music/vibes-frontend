import { useDesktopUpdate } from '../../hooks/useDesktopUpdate';
import { desktopBridge } from '../../utils/desktopBridge';
import { FormRow, FormSection, PushButton } from './controls';

export function DesktopUpdateSettings() {
  const state = useDesktopUpdate();
  if (!state) return null;
  const working =
    state.status === 'checking' ||
    state.status === 'downloading' ||
    state.status === 'installing';
  const ready = state.status === 'ready';
  const available =
    state.status === 'available' ||
    (state.status === 'error' && Boolean(state.version));
  const action = () => {
    const bridge = desktopBridge();
    if (!bridge) return;
    if (ready) void bridge.installUpdate();
    else if (available) void bridge.downloadUpdate();
    else void bridge.checkUpdate();
  };
  return (
    <FormSection
      id="setting-about-updates"
      title="Software Update"
      footer="Zoff checks automatically. Downloads and restarts happen only when you choose, so playback is never interrupted unexpectedly."
    >
      <FormRow
        label={state.version ? `Zoff ${state.version}` : 'Stable releases'}
        description={state.message}
      >
        <PushButton
          disabled={working || state.status === 'disabled'}
          onClick={action}
        >
          {ready
            ? 'Restart & Install'
            : available
              ? 'Download Update'
              : working
                ? 'Please Wait…'
                : 'Check for Updates'}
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

export function DesktopUpdateNotice() {
  const state = useDesktopUpdate();
  if (
    !state ||
    !['available', 'downloading', 'ready', 'installing'].includes(state.status)
  )
    return null;
  return (
    <button
      type="button"
      onClick={() =>
        window.dispatchEvent(
          new CustomEvent('zoff-command', { detail: 'about' }),
        )
      }
      className="text-primary-dark dark:text-primary-light hover:bg-theme-hover focus-visible:outline-primary text-ui mb-1 w-full rounded-lg px-3 py-2 text-left font-medium"
    >
      {state.status === 'ready'
        ? 'Update Ready to Install'
        : state.status === 'downloading'
          ? 'Downloading Update…'
          : state.status === 'installing'
            ? 'Installing Update…'
            : `Update to ${state.version}`}
    </button>
  );
}
