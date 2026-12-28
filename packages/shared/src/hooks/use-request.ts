import { useCallback, useEffect, useRef } from 'react';
import type { MutationArgs, RequestArgs, RequestResult } from '../requests';
import { safeWrapAsync } from '../wrap';

type ReadHandler<T> = (args: RequestArgs) => Promise<RequestResult<T>>;
type MutationHandler<Input, T> = (
  args: MutationArgs<Input>,
) => Promise<RequestResult<T>>;
type Params = RequestArgs['params'];

interface Options {
  params?: Params;
}

export function useRequest<T>(handler: ReadHandler<T>, params?: Params) {
  const [cancel, run] = useMutation<undefined, T>(handler, params);
  const load = useCallback(
    (options?: Options) => run(undefined, options),
    [run],
  );

  return [cancel, load] as const;
}

// Callers own any visible loading state. Background requests such as playback
// sync should never cause a render just because the network is busy.
export function useMutation<Input, T>(
  handler: MutationHandler<Input, T>,
  params: Params = {},
) {
  const current = useRef({ handler, params });
  const controller = useRef<AbortController | null>(null);

  current.current = { handler, params };

  const cancel = useCallback(() => {
    controller.current?.abort();
    controller.current = null;
  }, []);

  useEffect(() => cancel, [cancel]);

  const execute = useCallback(async (input: Input, options: Options = {}) => {
    controller.current?.abort();

    const request = new AbortController();
    controller.current = request;

    const [error, result] = await safeWrapAsync(
      current.current.handler({
        params: { ...current.current.params, ...options.params },
        input,
        signal: request.signal,
      }),
    );

    if (request.signal.aborted) return { data: null, error: '' };

    controller.current = null;

    return result ?? { data: null, error: error?.message ?? 'Request failed.' };
  }, []);

  return [cancel, execute] as const;
}
