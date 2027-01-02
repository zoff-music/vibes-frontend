import { api } from '@vibes/api';
import type { ChangelogReactions } from '@vibes/models';
import { changelogReactionRequestSchema } from '@vibes/models';
import { safeParse } from 'valibot';

export interface ReactionsData {
  reactions?: ChangelogReactions;
  error?: string;
}

export async function readReactions(
  version: string,
  signal: AbortSignal,
): Promise<ReactionsData> {
  const [error, reactions] = await api.get(
    '/changelogs/{platform}/{version}/reactions',
    { platform: 'desktop', version },
    { signal },
  );
  if (error || !reactions) return { error: 'Couldn’t load reactions.' };
  return { reactions };
}

export async function saveReaction(
  version: string,
  emoji: string | null,
  signal: AbortSignal,
): Promise<ReactionsData> {
  const parsed = safeParse(changelogReactionRequestSchema, { emoji });
  if (!parsed.success) return { error: 'Choose a release reaction.' };
  const [error, reactions] = await api.put(
    '/changelogs/{platform}/{version}/reactions',
    { platform: 'desktop', version },
    parsed.output,
    { signal },
  );
  if (error || !reactions) return { error: 'Couldn’t save your reaction.' };
  return { reactions };
}
