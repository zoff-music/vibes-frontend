import type { ClientActionFunctionArgs } from '@kasperrt/smolter/preact';
import { api, getAPIErrorMessage, getRequestErrorMessage } from '@vibes/api';
import type { AgentAccessData } from './clientLoader';

export async function clientAction({
  request,
}: ClientActionFunctionArgs): Promise<AgentAccessData> {
  const form = await request.formData();
  const intent = form.get('intent');
  const options = { signal: request.signal, retry: 0, cacheRequest: false };

  if (intent === 'revoke') {
    const [error, status] = await api.delete('/mcp/keys', null, options);
    if (error || !status) {
      return {
        error: await getRequestErrorMessage(
          error,
          'Could not revoke the key. Check its status before trying again.',
        ),
      };
    }
    return { status };
  }

  if (intent !== 'issue') return { error: 'Unknown agent access request.' };
  const [error, issued] = await api.post('/mcp/keys', null, {}, options);
  if (error || !issued) {
    const reason = error && (await getAPIErrorMessage(error));
    return {
      error:
        reason ??
        (await getRequestErrorMessage(
          error,
          'Could not generate a key. Check its status before trying again.',
        )),
    };
  }
  return { issued, status: { active: true } };
}
