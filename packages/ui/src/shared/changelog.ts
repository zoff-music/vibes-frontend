import type { ChangelogEmoji } from '@vibes/models';

export const releaseReactionLabels: Record<ChangelogEmoji, string> = {
  '👏': 'Applause',
  '💜': 'Love it',
  '🪩': 'Disco time',
  '🫠': 'Melting',
};

export function releaseReactionLabel(emoji: ChangelogEmoji, count: number) {
  return `${releaseReactionLabels[emoji]}, ${count} ${count === 1 ? 'reaction' : 'reactions'}`;
}
