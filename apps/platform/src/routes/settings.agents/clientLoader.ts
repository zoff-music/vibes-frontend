import type { ClientLoaderFunctionArgs } from '@kasperrt/smolter/preact';
import { api, getHttpError, getRequestErrorMessage } from '@vibes/api';
import type { McpKey, McpKeyStatus } from '@vibes/models';

export interface AgentAccessData {
  status?: McpKeyStatus;
  issued?: McpKey;
  error?: string;
}

export async function clientLoader({
  request,
}: ClientLoaderFunctionArgs): Promise<AgentAccessData> {
  const options = { signal: request.signal, retry: 0, cacheRequest: false };
  const [error, status] = await api.get('/mcp/keys', null, options);

  // A first visit can start here without a platform session. Only the
  // ordinary profile endpoint can establish the browser's signed cookie.
  if (error && getHttpError(error)?.response.status === 401) {
    const [profileError, profile] = await api.get('/sessions', null, options);
    if (!profileError && profile) return { status: { active: false } };
    return {
      error: await getRequestErrorMessage(
        profileError,
        'Could not load your Zoff session.',
      ),
    };
  }
  if (error || !status) {
    return {
      error: await getRequestErrorMessage(
        error,
        'Could not check agent access.',
      ),
    };
  }
  return { status };
}
