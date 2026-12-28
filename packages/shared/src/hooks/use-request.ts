import { useCallback, useEffect, useRef, useState } from 'react';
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
  const [pending, run] = useMutation<undefined, T>(handler, params);
  const load = useCallback(
    (options?: Options) => run(undefined, options),
    [run],
  );

  return [pending, load] as const;
}

export function useMutation<Input, T>(
  handler: MutationHandler<Input, T>,
  params: Params = {},
) {
  const current = useRef({ handler, params });
  const controller = useRef<AbortController | null>(null);
  const [pending, setPending] = useState(false);

  current.current = { handler, params };

  useEffect(() => () => controller.current?.abort(), []);

  const execute = useCallback(async (input: Input, options: Options = {}) => {
    controller.current?.abort();

    const request = new AbortController();
    controller.current = request;
    setPending(true);

    const [error, result] = await safeWrapAsync(
      current.current.handler({
        params: { ...current.current.params, ...options.params },
        input,
        signal: request.signal,
      }),
    );

    if (request.signal.aborted) return { data: null, error: '' };

    setPending(false);

    return result ?? { data: null, error: error?.message ?? 'Request failed.' };
  }, []);

  return [pending, execute] as const;
}
