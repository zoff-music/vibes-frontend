import { safeWrapAsync } from '@vibes/shared/wrap';

import {
  HTTPError,
  type RequestClientProps,
  type RequestDefinitions,
} from 'wiretyped';

type ApiFetchProvider = NonNullable<
  RequestClientProps<RequestDefinitions>['fetchProvider']
>;

type ApiFetchClient = InstanceType<ApiFetchProvider>;

type ApiFetchClientOptions = ConstructorParameters<ApiFetchProvider>[1];

type ApiGetOptions = Parameters<ApiFetchClient['get']>[1];

type ApiPutOptions = Parameters<ApiFetchClient['put']>[1];

type ApiPatchOptions = Parameters<ApiFetchClient['patch']>[1];

type ApiPostOptions = Parameters<ApiFetchClient['post']>[1];

type ApiDeleteOptions = Parameters<ApiFetchClient['delete']>[1];

type ApiFetchResult = ReturnType<ApiFetchClient['get']>;

type ApiFetchResponse = NonNullable<Awaited<ApiFetchResult>[1]>;

interface ApiRequestOptions {
  body?: BodyInit | null;
  credentials?: RequestCredentials;
  headers?: ApiFetchClientOptions['headers'];
  method: string;
  mode?: RequestMode;
  signal?: AbortSignal;
}

export interface ApiFetchLifecycle {
  beforeRequest?: (request: Request, routeTemplate?: string) => Request;
  afterResponse?: (request: Request, response: Response) => void;
  afterError?: (request: Request, error: Error) => void;
  afterRequest?: (request: Request) => void;
}

export type ApiFetch = (request: Request) => Promise<Response>;

export interface ApiHeadOptions {
  headers?: Record<string, string>;
  signal?: AbortSignal;
}

function mergeHeaders(
  defaults: ApiFetchClientOptions['headers'] | undefined,
  overrides: ApiFetchClientOptions['headers'] | undefined,
) {
  const headers = new Headers();
  const appendHeaders = (
    source: ApiFetchClientOptions['headers'] | undefined,
  ) => {
    if (!source) {
      return;
    }

    const sourceHeaders = new Headers(source as HeadersInit);
    sourceHeaders.forEach((value, key) => {
      headers.set(key, value);
    });
  };

  appendHeaders(defaults);
  appendHeaders(overrides);

  return headers;
}

function createFetchError(method: string, err: Error) {
  return Object.assign(
    Error(`error wrapping ${method} request in fetchClient`),
    {
      cause: err,
    },
  );
}

// An event stream runs until its subscription aborts it. WebKit can collect
// the merged signal (AbortSignal.any) and the Request signal that follows it
// while the body is still streaming; the abort then never reaches the fetch
// and the stream stays open. In the desktop app each leaked stream holds one
// of WebKit's six connections to the local server, until nothing loads. Keep
// both reachable until the subscription ends.
const openEventStreams = new Set<{ request: Request; signal: AbortSignal }>();

function holdUntilAborted(request: Request, signal: AbortSignal | undefined) {
  if (!signal || signal.aborted) return () => {};

  const stream = { request, signal };
  const release = () => openEventStreams.delete(stream);
  openEventStreams.add(stream);
  signal.addEventListener('abort', release, { once: true });

  return release;
}

export function createApiFetchProvider(
  lifecycle: ApiFetchLifecycle = {},
  fetcher: ApiFetch = fetch,
  routeTemplates: readonly string[] = [],
): ApiFetchProvider {
  return class ApiFetchProviderClient implements ApiFetchClient {
    private baseUrl: string;
    private options: ApiFetchClientOptions;

    constructor(baseUrl: string, options: ApiFetchClientOptions = {}) {
      this.baseUrl = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
      this.options = options;
    }

    config(options: ApiFetchClientOptions) {
      this.options = {
        ...this.options,
        ...options,
        headers: mergeHeaders(this.options.headers, options.headers),
      };
    }

    dispose() {}

    get(endpoint: string, options: ApiGetOptions) {
      return this.request(endpoint, {
        credentials: options.credentials,
        headers: options.headers,
        method: 'GET',
        mode: options.mode,
        signal: options.signal,
      });
    }

    put(endpoint: string, options: ApiPutOptions) {
      return this.request(endpoint, {
        body: options.body,
        credentials: options.credentials,
        headers: options.headers,
        method: 'PUT',
        mode: options.mode,
        signal: options.signal,
      });
    }

    patch(endpoint: string, options: ApiPatchOptions) {
      return this.request(endpoint, {
        body: options.body,
        credentials: options.credentials,
        headers: options.headers,
        method: 'PATCH',
        mode: options.mode,
        signal: options.signal,
      });
    }

    post(endpoint: string, options: ApiPostOptions) {
      return this.request(endpoint, {
        body: options.body,
        credentials: options.credentials,
        headers: options.headers,
        method: 'POST',
        mode: options.mode,
        signal: options.signal,
      });
    }

    delete(endpoint: string, options: ApiDeleteOptions) {
      return this.request(endpoint, {
        credentials: options.credentials,
        headers: options.headers,
        method: 'DELETE',
        mode: options.mode,
        signal: options.signal,
      });
    }

    private async request(
      endpoint: string,
      options: ApiRequestOptions,
    ): ApiFetchResult {
      const headers = mergeHeaders(this.options.headers, options.headers);
      const eventStream = headers
        .get('Accept')
        ?.split(',')
        .some(
          (value) =>
            value.split(';')[0]?.trim().toLowerCase() === 'text/event-stream',
        );
      // Subscription setup and reconnects are not bounded REST operations.
      const requestLifecycle: ApiFetchLifecycle = eventStream ? {} : lifecycle;
      const url = `${this.baseUrl}${endpoint.replace(/^\//, '')}`;
      const request = new Request(url, {
        body: options.body,
        method: options.method,
        mode: options.mode ?? this.options.mode,
        credentials: options.credentials ?? this.options.credentials,
        headers,
        // Open subscriptions immediately, but let the browser prioritize
        // hydration and player assets over these long-lived responses.
        ...(eventStream && { priority: 'low' as const }),
        ...(options.signal && { signal: options.signal }),
      });
      const pathname = new URL(url).pathname;
      const pathSegments = pathname.split('/');
      const routeTemplate =
        routeTemplates.find((template) => template === pathname) ??
        routeTemplates.find((template) => {
          const segments = template.split('/');

          return (
            segments.length === pathSegments.length &&
            segments.every(
              (segment, index) =>
                segment === pathSegments[index] ||
                (segment.startsWith('{') &&
                  segment.endsWith('}') &&
                  pathSegments[index] !== ''),
            )
          );
        });
      const lifecycleRequest =
        requestLifecycle.beforeRequest?.(request, routeTemplate) ?? request;
      const release = eventStream
        ? holdUntilAborted(lifecycleRequest, options.signal)
        : () => {};

      const [err, response] = await safeWrapAsync(fetcher(lifecycleRequest));

      if (err || !response?.ok) release();

      if (err || !response) {
        const normalizedErr = err ?? new Error('error fetching response');
        requestLifecycle.afterError?.(lifecycleRequest, normalizedErr);
        requestLifecycle.afterRequest?.(lifecycleRequest);

        return [createFetchError(options.method, normalizedErr), null];
      }

      requestLifecycle.afterResponse?.(lifecycleRequest, response);
      requestLifecycle.afterRequest?.(lifecycleRequest);

      if (response.ok) {
        return [null, response as ApiFetchResponse];
      }

      return [
        new HTTPError(
          response as ApiFetchResponse,
          `error in ${options.method} request in fetchClient`,
        ),
        null,
      ];
    }
  };
}

export async function headApiUrl(
  url: string,
  options: ApiHeadOptions = {},
  lifecycle: ApiFetchLifecycle = {},
  fetcher: ApiFetch = fetch,
  routeTemplate?: string,
): Promise<[Error | null, boolean | null]> {
  const request = new Request(url, {
    credentials: 'include',
    headers: options.headers,
    method: 'HEAD',
    ...(options.signal && { signal: options.signal }),
  });
  const lifecycleRequest =
    lifecycle.beforeRequest?.(request, routeTemplate) ?? request;
  const [err, response] = await safeWrapAsync(fetcher(lifecycleRequest));

  if (err || !response) {
    const normalizedErr = err ?? new Error('error fetching HEAD response');
    lifecycle.afterError?.(lifecycleRequest, normalizedErr);
    lifecycle.afterRequest?.(lifecycleRequest);

    return [createFetchError('HEAD', normalizedErr), null];
  }

  lifecycle.afterResponse?.(lifecycleRequest, response);
  lifecycle.afterRequest?.(lifecycleRequest);

  if (response.status === 404) {
    return [null, false];
  }

  if (response.ok) {
    return [null, true];
  }

  return [
    new HTTPError(
      response as ApiFetchResponse,
      'error in HEAD request in fetchClient',
    ),
    null,
  ];
}
