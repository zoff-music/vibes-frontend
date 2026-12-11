import type { ClientActionFunctionArgs } from '@kasperrt/smolter/preact';
import { api } from '@vibes/api';
import { changelogReactionRequestSchema } from '@vibes/models';
import { safeParse } from 'valibot';
import type { ReactionsData } from './clientLoader';

export async function clientAction({
  request,
}: ClientActionFunctionArgs): Promise<ReactionsData> {
  const form = await request.formData();
  const version = form.get('version');
  const parsed = safeParse(changelogReactionRequestSchema, {
    emoji: form.get('emoji'),
  });
  if (typeof version !== 'string' || !parsed.success)
    return { error: 'Choose a release reaction.' };
  const [error, reactions] = await api.put(
    '/changelogs/{platform}/{version}/reactions',
    { platform: 'desktop', version },
    parsed.output,
    { signal: request.signal },
  );
  if (error || !reactions) return { error: 'Couldn’t save your reaction.' };
  return { reactions };
}
