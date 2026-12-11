import { isChangelogEmoji } from '@vibes/models';
import data from 'emojibase-data/en/compact.json';

export interface PickerEmoji {
  emoji: string;
  label: string;
}

const catalogue = data.flatMap((base) => {
  if (base.order == null) return [];
  return [base, ...(base.skins ?? [])].map((item) => ({
    emoji: item.unicode,
    label: item.label,
    keywords: [item.label, ...(base.tags ?? [])].join(' ').toLowerCase(),
  }));
});

export function findPickerEmoji(query: string): readonly PickerEmoji[] {
  const term = query.trim();
  if (!term) return catalogue;
  if (isChangelogEmoji(term)) {
    return [
      catalogue.find((item) => item.emoji === term) ?? {
        emoji: term,
        label: term,
      },
    ];
  }
  const words = term.toLowerCase().split(/\s+/u);
  return catalogue.filter((item) =>
    words.every((word) => item.keywords.includes(word)),
  );
}
