import { useFetcher } from '@kasperrt/smolter/preact';
import type { SessionProfile } from '@vibes/models';
import { displayNameMaxLength } from '@vibes/models/limits';
import { showToast } from '@vibes/shared';
import { useEffect, useRef, useState } from 'preact/compat';
import { FormSection, PushButton, textField } from './controls';

interface AccountSettingsProps {
  profilePath: string;
  initialProfile: SessionProfile | null;
  onSavedName?: (name: string) => void;
}

export function AccountSettings({
  profilePath,
  initialProfile,
  onSavedName,
}: AccountSettingsProps) {
  const fetcher = useFetcher<{ profile?: SessionProfile; error?: string }>();
  const [draft, setDraft] = useState<string | null>(null);
  const [savedName, setSavedName] = useState(initialProfile?.name);
  const name = draft ?? savedName ?? '';
  const wasSaving = useRef(false);
  const saving = fetcher.state === 'submitting';
  const error = fetcher.data?.error ?? fetcher.error?.message;
  const loading = savedName === undefined && !error;
  const dirty = name.trim() !== savedName && name.trim().length > 0;

  useEffect(() => {
    if (loading && !fetcher.data && fetcher.state === 'idle') {
      void fetcher.load(profilePath);
    }
  }, [fetcher, loading, profilePath]);

  useEffect(() => {
    const profile = fetcher.data?.profile;
    if (!profile) return;
    setSavedName(profile.name);
    onSavedName?.(profile.name);
  }, [fetcher.data, onSavedName]);

  useEffect(() => {
    if (saving) wasSaving.current = true;
    if (fetcher.state !== 'idle' || !wasSaving.current) return;
    wasSaving.current = false;
    if (fetcher.data?.profile && !error) {
      setDraft(null);
      showToast('Name saved', 'success');
    }
  }, [saving, fetcher.state, fetcher.data, error]);

  return (
    <FormSection
      title="Account"
      description="Saved in your local Zoff session and used across every room you join."
    >
      <div
        id="setting-display-name"
        tabIndex={-1}
        className="@container outline-none"
      >
        <form
          method="post"
          action={profilePath}
          onSubmit={(event) => {
            event.preventDefault();
            if (!dirty || loading || saving) return;
            void fetcher.submit(event.currentTarget, {
              action: profilePath,
              method: 'post',
            });
          }}
          className="flex flex-col gap-3 px-4 py-3 @md:flex-row @md:items-center @md:justify-between @md:gap-6"
        >
          <label htmlFor="settings-display-name" className="min-w-0 flex-1">
            <span className="text-theme text-ui block font-medium">
              Display name
            </span>
            <span className="text-theme-muted text-caption mt-0.5 block leading-snug">
              Shown in room chat and each room’s People list.
            </span>
          </label>
          <div className="flex w-full shrink-0 items-center gap-2 @md:w-64">
            <input
              id="settings-display-name"
              name="name"
              required
              maxLength={displayNameMaxLength}
              disabled={loading || saving}
              placeholder={loading ? 'Loading…' : 'Your name'}
              value={name}
              onInput={(event) => setDraft(event.currentTarget.value)}
              className={textField}
            />
            <PushButton
              type="submit"
              variant={dirty ? 'primary' : 'secondary'}
              disabled={!dirty || loading || saving}
            >
              {saving ? 'Saving…' : 'Save'}
            </PushButton>
          </div>
        </form>
        {error && (
          <p role="alert" className="text-error px-4 pb-3 text-xs">
            {error}
          </p>
        )}
      </div>
    </FormSection>
  );
}
