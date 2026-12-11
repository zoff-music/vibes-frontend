import type { ChangelogEmoji } from '@vibes/models';
import { mobileApi } from '@/lib/api';

const path = '/changelogs/{platform}/{version}/reactions';

export function loadReleaseReactions(version: string, signal: AbortSignal) {
  return mobileApi.get(path, { platform: 'mobile', version }, { signal });
}

export function setReleaseReaction(
  version: string,
  emoji: ChangelogEmoji,
  signal: AbortSignal,
) {
  return mobileApi.put(
    path,
    { platform: 'mobile', version },
    { emoji },
    { signal },
  );
}
