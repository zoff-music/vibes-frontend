import { classNames } from '@vibes/shared';
import { changelogUrl } from '@vibes/shared/changelog';
import { ExternalLinkIcon } from '@vibes/ui/web';
import { useEffect, useState } from 'preact/compat';
import { useDesktopUpdate } from '../../hooks/useDesktopUpdate';
import {
  type DesktopUpdateState,
  desktopBridge,
} from '../../utils/desktopBridge';
import { FormRow, FormSection, PushButton } from './controls';
import { focusRing } from './desktopStyles';
import { ReleaseNotes } from './ReleaseNotes';
import { ReleaseReactions } from './ReleaseReactions';

interface InstalledRelease {
  version: string;
  notes: string;
}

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
  const [installed, setInstalled] = useState<InstalledRelease | null>(null);

  useEffect(() => {
    const bridge = desktopBridge();
    if (bridge)
      setInstalled({ version: bridge.version, notes: bridge.releaseNotes });
  }, []);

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
        <ReleaseNotes
          title={`What’s New in Zoff ${state.version}`}
          notes={state.notes}
          open
        />
      )}
      {installed?.notes && (
        <ReleaseNotes
          title={`What’s New in Zoff ${installed.version}`}
          notes={installed.notes}
          open={!state.notes}
        >
          <ReleaseReactions
            key={installed.version}
            version={installed.version}
          />
        </ReleaseNotes>
      )}
      <a
        href={changelogUrl('desktop')}
        target="_blank"
        rel="noopener noreferrer"
        className={classNames(
          'hover:bg-theme-hover flex items-center gap-4 px-4 py-3 transition-colors',
          focusRing,
        )}
      >
        <span className="min-w-0 flex-1">
          <span className="text-theme text-ui block font-medium">
            Full Changelog
          </span>
          <span className="text-theme-muted text-caption mt-0.5 block">
            Every Zoff Desktop release and what changed.
          </span>
        </span>
        <ExternalLinkIcon className="text-theme-muted size-4 shrink-0" />
      </a>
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
