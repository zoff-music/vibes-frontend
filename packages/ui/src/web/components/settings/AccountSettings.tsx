import { useFetcher } from '@kasperrt/smolter/preact';
import type { SessionProfile } from '@vibes/models';
import { showToast } from '@vibes/shared';
import { useEffect, useRef, useState } from 'preact/compat';
import { ProfileFields } from './ProfileFields';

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
  const [saved, setSaved] = useState(initialProfile);
  const wasSaving = useRef(false);
  const saving = fetcher.state === 'submitting';
  const error = fetcher.data?.error ?? fetcher.error?.message;
  const loading = !saved && !error;

  useEffect(() => {
    if (loading && !fetcher.data && fetcher.state === 'idle') {
      void fetcher.load(profilePath);
    }
  }, [fetcher, loading, profilePath]);

  useEffect(() => {
    const profile = fetcher.data?.profile;
    if (!profile) return;
    setSaved(profile);
    onSavedName?.(profile.name);
  }, [fetcher.data, onSavedName]);

  useEffect(() => {
    if (saving) wasSaving.current = true;
    if (fetcher.state !== 'idle' || !wasSaving.current) return;
    wasSaving.current = false;
    if (fetcher.data?.profile && !error) {
      showToast('Name saved', 'success');
    }
  }, [saving, fetcher.state, fetcher.data, error]);

  return (
    <ProfileFields
      profile={saved}
      error={error}
      saving={saving}
      profilePath={profilePath}
      onSave={(_, form) =>
        void fetcher.submit(form, { action: profilePath, method: 'post' })
      }
    />
  );
}
