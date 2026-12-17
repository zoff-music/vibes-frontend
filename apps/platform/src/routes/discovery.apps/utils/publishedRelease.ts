import type { getDesktopRelease, PublishedDesktopRelease } from '@vibes/api';

/** SSR resolves the release, while client navigation streams it into the links. */
export type DesktopReleaseData =
  PublishedDesktopRelease | null | Promise<PublishedDesktopRelease | null>;

let cache: { release: PublishedDesktopRelease | null; expires: number } | null =
  null;

export async function publishedDesktopRelease(read: typeof getDesktopRelease) {
  if (cache && cache.expires > Date.now()) return cache.release;
  const [, release] = await read();
  cache = { release, expires: Date.now() + (release ? 60_000 : 15_000) };
  return release;
}

export function resetPublishedDesktopRelease() {
  cache = null;
}
