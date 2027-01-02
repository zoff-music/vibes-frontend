import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import data from 'emojibase-data/en/compact.json' with { type: 'json' };

// Keep only the fields used by the reaction picker. The upstream file also
// carries grouping, presentation and hexadecimal identifiers for every skin.
export function emojiCatalogue() {
  const entries = data
    .filter(({ order }) => order != null)
    .map(({ label, order, tags, unicode, skins }) => ({
      label,
      order,
      tags,
      unicode,
      skins: skins?.map(({ label, unicode }) => ({ label, unicode })),
    }));
  const json = JSON.stringify(entries);
  const hash = createHash('sha256').update(json).digest('hex').slice(0, 16);
  const directory = join(import.meta.dirname, '../dist');
  const file = join(directory, `emoji-${hash}.json`);
  if (!existsSync(file)) {
    mkdirSync(directory, { recursive: true });
    const temporary = `${file}.${process.pid}.tmp`;
    writeFileSync(temporary, json);
    renameSync(temporary, file);
  }
  return { source: 'emojibase-data/en/compact.json', file };
}
