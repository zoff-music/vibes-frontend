import type { ChangelogReactions } from '@vibes/models';

export function releaseReactionCounts(reactions?: ChangelogReactions | null) {
  return Object.entries(reactions?.counts ?? {}).sort(
    ([emojiA, countA], [emojiB, countB]) =>
      countB - countA || emojiA.localeCompare(emojiB),
  );
}

export function releaseReactionLabel(emoji: string, count: number) {
  return `${emoji}, ${count} ${count === 1 ? 'reaction' : 'reactions'}`;
}
