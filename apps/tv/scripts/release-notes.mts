import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { findChangelogEntry, formatStoreNotes } from '@vibes/shared/changelog';

/**
 * Writes the Google Play and Samsung Seller Office "What's New" text for the
 * version in app.json from CHANGELOG.md. The Google Play metadata sync uploads
 * the Fastlane file; the Samsung text is pasted from docs/samsung-store.md.
 * Run this after every version bump: `pnpm --filter @vibes/tv release-notes`.
 * `--check` only reports files that are out of date.
 */
const root = path.resolve(import.meta.dirname, '..');
const storeLimit = 500;
const googlePlayPath = 'fastlane/metadata/android/en-US/changelogs/default.txt';
const listingDocs = ['docs/google-play.md', 'docs/samsung-store.md'];

export interface ReleaseNoteFile {
  path: string;
  contents: string;
}

const read = (file: string) => readFileSync(path.join(root, file), 'utf8');

function withReleaseNotesSection(markdown: string, notes: string) {
  const section = [
    '## Release notes',
    '',
    'Generated from `apps/tv/CHANGELOG.md` by',
    '`pnpm --filter @vibes/tv release-notes`. Do not edit by hand.',
    '',
    '```text',
    notes,
    '```',
    '',
  ].join('\n');
  const replaced = markdown.replace(
    /^## Release notes\n[\s\S]*?(?=^## |(?![\s\S]))/m,
    `${section}\n`,
  );
  if (replaced === markdown && !markdown.includes(section)) {
    throw new Error('Listing document has no "## Release notes" section.');
  }
  return replaced;
}

export function storeReleaseNotes(): ReleaseNoteFile[] {
  const version = (
    JSON.parse(read('app.json')) as { expo: { version: string } }
  ).expo.version;
  const entry = findChangelogEntry(read('CHANGELOG.md'), version);
  if (!entry) {
    throw new Error(
      `apps/tv/CHANGELOG.md has no "## ${version} - YYYY-MM-DD" entry.`,
    );
  }
  const notes = formatStoreNotes(entry, storeLimit);

  return [
    { path: googlePlayPath, contents: `${notes}\n` },
    ...listingDocs.map((doc) => ({
      path: doc,
      contents: withReleaseNotesSection(read(doc), notes),
    })),
  ];
}

if (path.resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes('--check');
  const stale = storeReleaseNotes().filter(
    (file) => read(file.path) !== file.contents,
  );
  if (check && stale.length > 0) {
    console.error(
      `Out of date: ${stale.map((file) => file.path).join(', ')}. Run pnpm --filter @vibes/tv release-notes.`,
    );
    process.exit(1);
  }
  if (!check) {
    for (const file of stale) {
      writeFileSync(path.join(root, file.path), file.contents);
    }
  }
  console.log(
    stale.length > 0 && !check
      ? `Updated ${stale.map((file) => file.path).join(', ')}`
      : 'Store release notes match CHANGELOG.md',
  );
}
