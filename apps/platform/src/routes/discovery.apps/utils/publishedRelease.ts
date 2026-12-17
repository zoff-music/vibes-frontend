import type { getDesktopRelease, PublishedDesktopRelease } from '@vibes/api';

/** SSR resolves the release, while client navigation streams it into the links. */
export type DesktopReleaseData =
  PublishedDesktopRelease | null | Promise<PublishedDesktopRelease | null>;

let cache: { release: PublishedDesktopRelease | null; expires: number } | null =
  null;

export function publishedDesktopRelease(
  read: typeof getDesktopRelease,
): DesktopReleaseData {
  // An already-resolved promise still shows Smolter's fallback for one render.
  if (cache && cache.expires > Date.now()) return cache.release;
  return read().then(([, release]) => {
    cache = { release, expires: Date.now() + (release ? 60_000 : 15_000) };
    return release;
  });
}

export function resetPublishedDesktopRelease() {
  cache = null;
}
