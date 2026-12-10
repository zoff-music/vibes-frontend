import { readFileSync } from 'node:fs';
import path from 'node:path';
import { changelogProblems, parseReleaseNotes } from '@vibes/shared/changelog';
import { describe, expect, it } from 'vitest';
import { desktopReleaseNotes, desktopVersion } from './releaseNotes.ts';

const desktop = path.resolve(import.meta.dirname, '..');

describe('desktop changelog', () => {
  it('has a well-formed entry for the version being released', () => {
    expect(
      changelogProblems(
        readFileSync(path.join(desktop, 'CHANGELOG.md'), 'utf8'),
        desktopVersion(),
      ),
      'Add a "## <version> - YYYY-MM-DD" entry with Features/Fixes bullets to apps/desktop/CHANGELOG.md',
    ).toEqual([]);
  });

  it('publishes notes the app can render for the current and older versions', () => {
    const current = parseReleaseNotes(desktopReleaseNotes());

    expect(current.features.length + current.fixes.length).toBeGreaterThan(0);
    expect(parseReleaseNotes(desktopReleaseNotes('0.0.13')).fixes).toHaveLength(
      1,
    );
    expect(() => desktopReleaseNotes('9.9.9')).toThrow(/no "## 9.9.9/);
  });
});
