import { useCallback, useEffect, useRef } from 'react';
import type { RequestResult } from '../requests';
import { safeWrapAsync } from '../wrap';

// One in-flight operation per owner. Replacing or unmounting the owner
// cancels its previous work, including any dependent requests.
export function useRequestSignal(owner?: unknown) {
  const active = useRef<{
    owner?: unknown;
    controller: AbortController;
  } | null>(null);
  const cancel = useCallback(() => {
    active.current?.controller.abort();
    active.current = null;
  }, []);
  useEffect(
    () => () => {
      if (active.current?.owner === owner) cancel();
    },
    [cancel, owner],
  );
  const start = useCallback(() => {
    cancel();
    const controller = new AbortController();
    active.current = { owner, controller };
    return controller.signal;
  }, [cancel, owner]);
  return [cancel, start] as const;
}

// The caller owns UI state. A superseded request has no result to apply.
export function useRequest<Args extends unknown[], T>(
  request: (
    ...args: [...Args, signal: AbortSignal]
  ) => Promise<RequestResult<T>>,
  owner?: unknown,
) {
  const [cancel, start] = useRequestSignal(owner);
  const run = useCallback(
    async (...args: Args): Promise<RequestResult<T> | null> => {
      const signal = start();
      const [error, result] = await safeWrapAsync(request(...args, signal));
      if (signal.aborted) return null;
      return (
        result ?? { data: null, error: error?.message ?? 'Request failed.' }
      );
    },
    [request, start],
  );
  return [cancel, run] as const;
}
