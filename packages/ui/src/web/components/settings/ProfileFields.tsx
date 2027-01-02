import type { SessionProfile } from '@vibes/models';
import { displayNameMaxLength } from '@vibes/models/limits';
import { useEffect, useState } from 'preact/compat';
import { FormSection, PushButton, textField } from './controls';

interface ProfileFieldsProps {
  profile: SessionProfile | null;
  error?: string;
  saving: boolean;
  profilePath?: string;
  onSave: (name: string, form: HTMLFormElement) => void;
}

export function ProfileFields({
  profile,
  error,
  saving,
  profilePath,
  onSave,
}: ProfileFieldsProps) {
  const [draft, setDraft] = useState<string | null>(null);
  const savedName = profile?.name;
  const name = draft ?? savedName ?? '';
  const loading = savedName === undefined && !error;
  const dirty = name.trim() !== savedName && name.trim().length > 0;
  useEffect(() => {
    setDraft((current) => (current?.trim() === savedName ? null : current));
  }, [savedName]);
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
          {...(profilePath && { action: profilePath })}
          onSubmit={(event) => {
            event.preventDefault();
            if (!dirty || loading || saving) return;
            onSave(name.trim(), event.currentTarget);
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
