import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  findChangelogEntry,
  formatReleaseNotesMarkdown,
} from '@vibes/shared/changelog';

const desktop = path.resolve(import.meta.dirname, '..');

export function desktopVersion() {
  return (
    JSON.parse(
      readFileSync(path.join(desktop, 'src-tauri/tauri.conf.json'), 'utf8'),
    ) as { version: string }
  ).version;
}

/**
 * The CHANGELOG.md notes for one version, as Markdown. The bridge embeds the
 * running version's notes and release.sh publishes the new version's notes
 * in the update feed, so a release without an entry fails to build.
 */
export function desktopReleaseNotes(version = desktopVersion()) {
  const entry = findChangelogEntry(
    readFileSync(path.join(desktop, 'CHANGELOG.md'), 'utf8'),
    version,
  );
  if (!entry) {
    throw new Error(
      `apps/desktop/CHANGELOG.md has no "## ${version} - YYYY-MM-DD" entry.`,
    );
  }
  return formatReleaseNotesMarkdown(entry);
}

if (path.resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
  process.stdout.write(desktopReleaseNotes(process.argv[2]));
}
