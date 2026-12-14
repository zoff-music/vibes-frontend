import { safeWrapAsync } from '@vibes/shared/wrap';

/** SSR resolves the version, while client navigation streams it into the links. */
export type DesktopVersion = string | null | Promise<string | null>;

/** Written last by the release job, so its presence means every file is live. */
const feedUrl = 'https://assets.zoff.me/desktop/latest.json';
const VERSION = /^\d+\.\d+\.\d+$/;

let cache: { version: string | null; expires: number } | null = null;

async function readVersion() {
  const [error, response] = await safeWrapAsync(
    fetch(feedUrl, { signal: AbortSignal.timeout(2500) }),
  );
  if (error || !response?.ok) return null;
  const [parseError, body] = await safeWrapAsync(
    response.json() as Promise<{ version?: unknown }>,
  );
  if (parseError || typeof body?.version !== 'string') return null;

  return VERSION.test(body.version) ? body.version : null;
}

/**
 * The published desktop version, or null until a release is live. Download
 * links are only shown for a published release, never ahead of the files.
 */
export async function publishedDesktopVersion(): Promise<string | null> {
  if (cache && cache.expires > Date.now()) return cache.version;
  const version = await readVersion();
  cache = { version, expires: Date.now() + (version ? 60_000 : 15_000) };

  return version;
}

export function resetPublishedDesktopVersion() {
  cache = null;
}
