/**
 * A web or mail link outside the page's own origin, which belongs in the
 * user's browser rather than in a Zoff window.
 */
export function externalLink(href: string | URL | undefined, base: string) {
  if (href === undefined || !URL.canParse(String(href), base)) return null;
  const url = new URL(String(href), base);
  if (url.origin === new URL(base).origin) return null;
  return ['http:', 'https:', 'mailto:'].includes(url.protocol) ? url : null;
}
