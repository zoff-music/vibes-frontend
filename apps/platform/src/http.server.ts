import {
  createApiClientWithBaseUrl,
  createApiV3ClientWithBaseUrl,
} from '@vibes/api';
import { createTracedApiFetchLifecycle } from '@vibes/serve/api-tracing';
import { getServerRequestHeaders } from '@vibes/serve/request-headers';
import { safeWrap } from '@vibes/shared';

const FALLBACK_API_BASE_URL = 'http://localhost:8080';
const serviceName =
  process?.env?.OTEL_SERVICE_NAME ?? 'vibes-frontend-platform';

function resolveServerApiBaseUrl(request?: Request) {
  const internalApiUrl =
    typeof process !== 'undefined'
      ? process.env?.VITE_API_URL_INTERNAL
      : undefined;

  if (internalApiUrl) {
    return internalApiUrl;
  }

  if (request) {
    const [urlErr, originUrl] = safeWrap(() => new URL(request.url));

    if (!urlErr && originUrl) {
      if (
        (originUrl.hostname === 'localhost' ||
          originUrl.hostname === '127.0.0.1') &&
        (originUrl.port === '' || originUrl.port === '80')
      ) {
        return 'http://localhost:8080';
      }

      return originUrl.origin;
    }
  }

  const runtimeApiUrl =
    typeof process !== 'undefined' ? process.env?.VITE_API_URL : undefined;

  if (runtimeApiUrl) {
    return runtimeApiUrl;
  }

  return FALLBACK_API_BASE_URL;
}

const isDesktop =
  typeof process !== 'undefined' && process.env?.ZOFF_DESKTOP === 'true';

export function getServerApi(request?: Request) {
  const baseUrl = resolveServerApiBaseUrl(request);

  return createApiClientWithBaseUrl(baseUrl, {
    customHeaders: getServerRequestHeaders(request),
    ...(!isDesktop && {
      fetchLifecycle: createTracedApiFetchLifecycle(serviceName),
    }),
  });
}

export function getServerApiV3(request?: Request) {
  return createApiV3ClientWithBaseUrl(resolveServerApiBaseUrl(request), {
    customHeaders: getServerRequestHeaders(request),
    ...(!isDesktop && {
      fetchLifecycle: createTracedApiFetchLifecycle(serviceName),
    }),
  });
}
