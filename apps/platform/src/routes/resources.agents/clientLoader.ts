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

  // General settings already loads the profile and establishes the cookie
  // on a first visit. Don't start a second session in parallel.
  if (error && getHttpError(error)?.response.status === 401) {
    return { status: { active: false } };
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
