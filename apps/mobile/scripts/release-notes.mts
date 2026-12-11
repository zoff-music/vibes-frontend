import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { findChangelogEntry, formatStoreNotes } from '@vibes/shared/changelog';

/**
 * Writes the App Store and Google Play "What's New" text for the version in
 * app.json from CHANGELOG.md. The store metadata sync uploads these files, so
 * run this after every version bump: `pnpm --filter @vibes/mobile release-notes`.
 * `--check` only reports files that are out of date.
 */
const root = path.resolve(import.meta.dirname, '..');
const appStoreLimit = 4000;
const googlePlayLimit = 500;
const storeConfigPath = 'docs/app-store/metadata/store.config.json';
const googlePlayPath = 'fastlane/metadata/android/en-US/changelogs/default.txt';

interface StoreConfig {
  apple: { info: Record<string, { releaseNotes: string }> };
}

export interface ReleaseNoteFile {
  path: string;
  contents: string;
}

const read = (file: string) => readFileSync(path.join(root, file), 'utf8');

export function storeReleaseNotes(): ReleaseNoteFile[] {
  const version = (
    JSON.parse(read('app.json')) as { expo: { version: string } }
  ).expo.version;
  const entry = findChangelogEntry(read('CHANGELOG.md'), version);
  if (!entry) {
    throw new Error(
      `apps/mobile/CHANGELOG.md has no "## ${version} - YYYY-MM-DD" entry.`,
    );
  }

  const config = JSON.parse(read(storeConfigPath)) as StoreConfig;
  for (const locale of Object.values(config.apple.info)) {
    locale.releaseNotes = formatStoreNotes(entry, appStoreLimit);
  }

  return [
    {
      path: 'src/constants/latest-release.json',
      contents: `${JSON.stringify(entry, null, 2)}\n`,
    },
    {
      path: storeConfigPath,
      contents: `${JSON.stringify(config, null, 2)}\n`,
    },
    {
      path: googlePlayPath,
      contents: `${formatStoreNotes(entry, googlePlayLimit)}\n`,
    },
  ];
}

if (path.resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes('--check');
  const stale = storeReleaseNotes().filter(
    (file) =>
      !existsSync(path.join(root, file.path)) ||
      read(file.path) !== file.contents,
  );
  if (check && stale.length > 0) {
    console.error(
      `Out of date: ${stale.map((file) => file.path).join(', ')}. Run pnpm --filter @vibes/mobile release-notes.`,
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
