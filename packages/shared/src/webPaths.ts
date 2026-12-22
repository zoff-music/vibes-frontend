/**
 * First path segments on zoff.me that belong to web pages, files or other
 * apps rather than rooms. Native apps must never treat these as room ids, and
 * the universal/app link manifests must not claim them.
 */
export const webOnlyPathSegments = [
  '.well-known',
  'add',
  'admin',
  'assets',
  'callback',
  'casting',
  'desktop',
  'discovery',
  'embed',
  'faq',
  'features',
  'library',
  'llms.txt',
  'maintenance.html',
  'preferences',
  'privacy-policy',
  'resources',
  'robots.txt',
  'security',
  'settings',
  'sitemap.xml',
  'site.webmanifest',
  'terms-of-service',
] as const;

/** `/rooms/<segment>` pages that are not room redirects. */
export const webOnlyRoomPathSegments = [
  'create',
  'explore',
  'generations',
] as const;

// Pairing links can open the native controller, so they stay in the app-link
// manifest while remaining reserved for the room URL parser.
const nonRoomPaths = new Set<string>([
  ...webOnlyPathSegments,
  'remote',
  'remotes',
]);
const webOnlyRooms = new Set<string>(webOnlyRoomPathSegments);

/** Returns the room id a zoff.me pathname points at, or an empty string. */
export function roomIdFromWebPath(pathname: string) {
  const segments = pathname.split('/').filter(Boolean);
  const [first = '', second = ''] = segments;

  if (segments.length === 1) {
    if (nonRoomPaths.has(first.toLowerCase()) || first.includes('.')) return '';
    return first;
  }

  if (segments.length !== 2 || first.toLowerCase() !== 'rooms') return '';
  if (webOnlyRooms.has(second.toLowerCase())) return '';

  return second;
}
