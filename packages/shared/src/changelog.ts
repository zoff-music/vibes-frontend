/**
 * Release notes for the shipped apps (Desktop, Mobile and TV) live in each
 * app's CHANGELOG.md. Every release is one entry:
 *
 *   ## 1.2.3 - 2026-12-10
 *
 *   ### Features
 *
 *   - Something new people can try.
 *
 *   ### Fixes
 *
 *   - Something that works better now.
 *
 * Newest first. Store "What's New" text and the desktop update notes are
 * generated from these entries, so bullets are written for listeners.
 */
export type ChangelogApp = 'desktop' | 'mobile' | 'tv';

export interface ReleaseNotes {
  features: string[];
  fixes: string[];
}

export interface ChangelogEntry extends ReleaseNotes {
  version: string;
  date: string;
}

const repository = 'https://github.com/zoff-music/vibes-frontend';
const versionPattern = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
const headingPattern = /^## (\S+) - (\d{4}-\d{2}-\d{2})$/;
const sections = {
  features: 'Features',
  fixes: 'Fixes',
} as const satisfies Record<keyof ReleaseNotes, string>;
const sectionKeys = Object.keys(sections) as (keyof ReleaseNotes)[];

/** The full changelog on GitHub, for "see every release" links. */
export function changelogUrl(app: ChangelogApp) {
  return `${repository}/blob/main/apps/${app}/CHANGELOG.md`;
}

function sectionFor(line: string) {
  const title = line.slice(4).trim().toLowerCase();
  return sectionKeys.find((key) => sections[key].toLowerCase() === title);
}

/** Bullets under "### Features" and "### Fixes"; wrapped lines are joined. */
export function parseReleaseNotes(markdown: string): ReleaseNotes {
  const notes: ReleaseNotes = { features: [], fixes: [] };
  let section: keyof ReleaseNotes | undefined;
  let bullets: string[] | undefined;

  for (const line of markdown.split(/\r?\n/)) {
    if (line.startsWith('### ')) {
      section = sectionFor(line);
      bullets = undefined;
      continue;
    }
    if (!section) continue;
    if (line.startsWith('- ')) {
      bullets = notes[section];
      bullets.push(line.slice(2).trim());
      continue;
    }
    const last = bullets?.length ? bullets.length - 1 : -1;
    if (bullets && last >= 0 && /^\s+\S/.test(line)) {
      bullets[last] = `${bullets[last]} ${line.trim()}`;
    }
  }

  return notes;
}

/** Every "## x.y.z - YYYY-MM-DD" entry, in file order (newest first). */
export function parseChangelog(markdown: string): ChangelogEntry[] {
  const entries: ChangelogEntry[] = [];

  for (const block of markdown.split(/^(?=## )/m)) {
    const heading = headingPattern.exec(block.split(/\r?\n/, 1)[0] ?? '');
    if (!heading) continue;
    entries.push({
      version: heading[1] ?? '',
      date: heading[2] ?? '',
      ...parseReleaseNotes(block),
    });
  }

  return entries;
}

export function findChangelogEntry(markdown: string, version: string) {
  return parseChangelog(markdown).find((entry) => entry.version === version);
}

/** The body of one entry, as published in the desktop update feed. */
export function formatReleaseNotesMarkdown(notes: ReleaseNotes) {
  return sectionKeys
    .filter((key) => notes[key].length > 0)
    .map(
      (key) =>
        `### ${sections[key]}\n\n${notes[key].map((item) => `- ${item}`).join('\n')}`,
    )
    .join('\n\n');
}

function compareVersions(left: string, right: string) {
  const a = left.split('.').map(Number);
  const b = right.split('.').map(Number);
  return (
    (a[0] ?? 0) - (b[0] ?? 0) ||
    (a[1] ?? 0) - (b[1] ?? 0) ||
    (a[2] ?? 0) - (b[2] ?? 0)
  );
}

/**
 * Problems that would publish wrong or missing release notes. The newest
 * entry must be the version the app is about to ship.
 */
export function changelogProblems(markdown: string, currentVersion: string) {
  const problems: string[] = [];
  const entries = parseChangelog(markdown);
  const headings = markdown
    .split(/\r?\n/)
    .filter((line) => line.startsWith('## '));

  for (const line of headings) {
    const heading = headingPattern.exec(line);
    if (!heading || !versionPattern.test(heading[1] ?? '')) {
      problems.push(`"${line}" must look like "## 1.2.3 - YYYY-MM-DD".`);
    }
  }
  for (const line of markdown.split(/\r?\n/)) {
    if (line.startsWith('### ') && !sectionFor(line)) {
      problems.push(`"${line}" must be "### Features" or "### Fixes".`);
    }
  }
  entries.forEach((entry, index) => {
    if (entry.features.length + entry.fixes.length === 0) {
      problems.push(
        `${entry.version} needs at least one Features or Fixes bullet.`,
      );
    }
    for (const bullet of [...entry.features, ...entry.fixes]) {
      if (/[<>]/.test(bullet)) {
        problems.push(
          `${entry.version}: "${bullet}" uses < or >. The App Store rejects What's New text that looks like markup.`,
        );
      }
    }
    const older = entries[index + 1];
    if (older && compareVersions(entry.version, older.version) <= 0) {
      problems.push(
        `${entry.version} must be newer than ${older.version} below it.`,
      );
    }
    if (older && entry.date < older.date) {
      problems.push(`${entry.version} is dated before ${older.version}.`);
    }
  });
  if (entries[0]?.version !== currentVersion) {
    problems.push(
      `The newest entry must be ${currentVersion}, the version being released.`,
    );
  }

  return problems;
}

/**
 * Plain-text "What's New" for app stores. Bullets that do not fit `limit`
 * characters are summarised by a final line, so store limits never fail an
 * upload.
 */
export function formatStoreNotes(notes: ReleaseNotes, limit: number) {
  const more = '• More improvements and fixes';
  const titles: Record<keyof ReleaseNotes, string> = {
    features: 'New',
    fixes: 'Fixes',
  };
  const kept: ReleaseNotes = { features: [], fixes: [] };
  const render = (value: ReleaseNotes, truncated: boolean) => {
    const blocks = sectionKeys
      .filter((key) => value[key].length > 0)
      .map(
        (key) =>
          `${titles[key]}\n${value[key].map((item) => `• ${item}`).join('\n')}`,
      );
    if (truncated) blocks.push(more);
    return blocks.join('\n\n');
  };
  const total = notes.features.length + notes.fixes.length;
  let count = 0;

  for (const key of sectionKeys) {
    for (const item of notes[key]) {
      const next = { ...kept, [key]: [...kept[key], item] };
      const truncated = count + 1 < total;
      if (render(next, truncated).length > limit) {
        return render(kept, true);
      }
      kept[key] = next[key];
      count += 1;
    }
  }

  return render(kept, false);
}
