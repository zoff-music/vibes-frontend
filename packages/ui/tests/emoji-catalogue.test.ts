import { readFileSync } from 'node:fs';
import upstream from 'emojibase-data/en/compact.json';
import { expect, it } from 'vitest';
import { emojiCatalogue } from '../scripts/emoji-catalogue.mts';

function choices(entries: typeof upstream) {
  return entries.flatMap((base) =>
    [base, ...(base.skins ?? [])].map(({ label, unicode }) => ({
      unicode,
      label,
      tags: base.tags,
    })),
  );
}

it('packages every selectable emoji and skin with the same order, label and search terms', () => {
  const { file } = emojiCatalogue();
  const packaged = readFileSync(file, 'utf8');
  expect(packaged).not.toContain('"hexcode"');
  expect(choices(JSON.parse(packaged))).toEqual(
    choices(upstream.filter(({ order }) => order != null)),
  );
});
