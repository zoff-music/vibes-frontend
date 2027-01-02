import type { SessionProfile } from '@vibes/models';
import { showToast } from '@vibes/shared';
import { useRequestSignal } from '@vibes/shared/use-request';
import { useEffect, useState } from 'preact/hooks';
import { requestProfile } from '../requests/profile';

export function useProfile() {
  const [profile, setProfile] = useState<SessionProfile | null>(null);
  const [error, setError] = useState<string>();
  const [saving, setSaving] = useState(false);
  const [, start] = useRequestSignal();
  useEffect(() => {
    const signal = start();
    void requestProfile(signal).then((result) => {
      if (signal.aborted) return;
      setProfile(result.profile ?? null);
      setError(result.error);
    });
  }, [start]);
  async function saveName(name: string) {
    const signal = start();
    setSaving(true);
    const result = await requestProfile(signal, name);
    if (signal.aborted) return;
    setSaving(false);
    setError(result.error);
    if (result.profile) {
      setProfile(result.profile);
      showToast('Name saved', 'success');
    }
  }
  return { profile, error, saving, saveName };
}
