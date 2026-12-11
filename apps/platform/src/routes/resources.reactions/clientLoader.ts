import type { ClientLoaderFunctionArgs } from '@kasperrt/smolter/preact';
import { api } from '@vibes/api';
import type { ChangelogReactions } from '@vibes/models';

export interface ReactionsData {
  reactions?: ChangelogReactions;
  error?: string;
}

export async function clientLoader({
  request,
}: ClientLoaderFunctionArgs): Promise<ReactionsData> {
  const version = new URL(request.url).searchParams.get('version') ?? '';
  const [error, reactions] = await api.get(
    '/changelogs/{platform}/{version}/reactions',
    { platform: 'desktop', version },
    { signal: request.signal },
  );
  if (error || !reactions) return { error: 'Couldn’t load reactions.' };
  return { reactions };
}
