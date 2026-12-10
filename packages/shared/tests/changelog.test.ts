import { describe, expect, it } from 'vitest';
import {
  changelogProblems,
  changelogUrl,
  findChangelogEntry,
  formatReleaseNotesMarkdown,
  formatStoreNotes,
  parseChangelog,
  parseReleaseNotes,
} from '../src/changelog.ts';

const changelog = `# Zoff Example changelog

Intro text is ignored.

## 1.1.0 - 2026-12-10

### Features

- Floating room suggestions while typing a name,
  with keyboard support.
- Cover tint.

### Fixes

- Inputs keep their padding.

## 1.0.0 - 2026-12-01

### Features

- First release.
`;

describe('changelog parsing', () => {
  it('reads entries newest first and joins wrapped bullets', () => {
    expect(parseChangelog(changelog)).toEqual([
      {
        version: '1.1.0',
        date: '2026-12-10',
        features: [
          'Floating room suggestions while typing a name, with keyboard support.',
          'Cover tint.',
        ],
        fixes: ['Inputs keep their padding.'],
      },
      {
        version: '1.0.0',
        date: '2026-12-01',
        features: ['First release.'],
        fixes: [],
      },
    ]);
    expect(findChangelogEntry(changelog, '1.0.0')?.features).toEqual([
      'First release.',
    ]);
    expect(findChangelogEntry(changelog, '9.9.9')).toBeUndefined();
  });

  it('round-trips the feed markdown and reads plain text as no bullets', () => {
    const entry = findChangelogEntry(changelog, '1.1.0');
    if (!entry) throw new Error('missing entry');
    const markdown = formatReleaseNotesMarkdown(entry);

    expect(markdown).toBe(
      '### Features\n\n- Floating room suggestions while typing a name, with keyboard support.\n- Cover tint.\n\n### Fixes\n\n- Inputs keep their padding.',
    );
    expect(parseReleaseNotes(markdown)).toEqual({
      features: entry.features,
      fixes: entry.fixes,
    });
    expect(parseReleaseNotes('Zoff 0.0.14')).toEqual({
      features: [],
      fixes: [],
    });
  });

  it('links to the app changelog on GitHub', () => {
    expect(changelogUrl('desktop')).toBe(
      'https://github.com/zoff-music/vibes-frontend/blob/main/apps/desktop/CHANGELOG.md',
    );
  });
});

describe('changelog validation', () => {
  it('accepts a well-formed changelog for the version being released', () => {
    expect(changelogProblems(changelog, '1.1.0')).toEqual([]);
  });

  it('requires the released version to be the newest entry', () => {
    expect(changelogProblems(changelog, '1.2.0')).toEqual([
      'The newest entry must be 1.2.0, the version being released.',
    ]);
  });

  it('rejects malformed headings, unknown sections, empty and unordered entries', () => {
    const broken = `## 1.0.0 - 2026-12-01

### Features

- First.

## 1.1.0 - 2026-11-01

### Changed

- Nope.

## v2 - today
`;

    expect(changelogProblems(broken, '1.0.0')).toEqual([
      '"## v2 - today" must look like "## 1.2.3 - YYYY-MM-DD".',
      '"### Changed" must be "### Features" or "### Fixes".',
      '1.0.0 must be newer than 1.1.0 below it.',
      '1.1.0 needs at least one Features or Fixes bullet.',
    ]);
  });

  it('rejects bullets that the App Store would read as markup', () => {
    const markup = `## 1.0.0 - 2026-12-01

### Fixes

- zoff.me/rooms/<name> links open the room.
`;

    expect(changelogProblems(markup, '1.0.0')).toEqual([
      `1.0.0: "zoff.me/rooms/<name> links open the room." uses < or >. The App Store rejects What's New text that looks like markup.`,
    ]);
  });
});

describe('store notes', () => {
  const notes = {
    features: ['Room suggestions.', 'Cover tint.'],
    fixes: ['Input padding.'],
  };

  it('formats sections as plain-text bullets', () => {
    expect(formatStoreNotes(notes, 500)).toBe(
      'New\n• Room suggestions.\n• Cover tint.\n\nFixes\n• Input padding.',
    );
  });

  it('summarises bullets that do not fit the store limit', () => {
    const short = formatStoreNotes(notes, 60);

    expect(short).toBe(
      'New\n• Room suggestions.\n\n• More improvements and fixes',
    );
    expect(short.length).toBeLessThanOrEqual(60);
  });
});
