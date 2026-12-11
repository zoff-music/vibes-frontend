import { readFileSync } from 'node:fs';
import path from 'node:path';
import { changelogProblems } from '@vibes/shared/changelog';
import { describe, expect, it } from 'vitest';
import { storeReleaseNotes } from '../scripts/release-notes.mts';

const appRoot = path.resolve(import.meta.dirname, '..');
const read = (file: string) => readFileSync(path.join(appRoot, file), 'utf8');
const version = (JSON.parse(read('app.json')) as { expo: { version: string } })
  .expo.version;

describe('mobile changelog', () => {
  it('has a well-formed entry for the version being released', () => {
    expect(
      changelogProblems(read('CHANGELOG.md'), version),
      'Add a "## <version> - YYYY-MM-DD" entry with Features/Fixes bullets to apps/mobile/CHANGELOG.md',
    ).toEqual([]);
  });

  it('keeps the in-app and store release notes in sync with the changelog', () => {
    for (const file of storeReleaseNotes()) {
      expect(
        read(file.path),
        `${file.path} is stale. Run pnpm --filter @vibes/mobile release-notes`,
      ).toBe(file.contents);
    }
  });
});
