import type { Providers } from '@vibes/models';
import { useRequestSignal } from '@vibes/shared/use-request';
import { useCallback, useEffect, useState } from 'react';
import { useToast } from '@/components/toast';
import { loadProviders } from '@/requests/load-providers';
import { useAppResume } from './use-app-resume';

const noProviders: Providers = [];

export function useProviders() {
  const [providers, setProviders] = useState<Providers | null>(null);
  const { showToast } = useToast();
  const [, start] = useRequestSignal();
  const load = useCallback(async () => {
    if (providers) return;
    const signal = start();
    const result = await loadProviders(signal);
    if (signal.aborted) return;
    if (result.data) setProviders(result.data);
    else showToast(result.error);
  }, [providers, showToast, start]);
  useEffect(() => {
    void load();
  }, [load]);
  useAppResume(providers ? null : load);
  return providers ?? noProviders;
}
