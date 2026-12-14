import type { PublicRoomV3 } from '@vibes/models';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { sitemapPaths } from '../src/routes/sitemap[.]xml/utils/paths';
import { build } from './build';

const origin = 'https://zoff.me';
const guides = sitemapPaths.filter((path) => path.startsWith('/discovery/'));

beforeEach(() => {
  vi.stubEnv('CONTACT_EMAIL', 'contact@example.test');
  vi.stubEnv('PRIVACY_EMAIL', 'privacy@example.test');
  vi.stubEnv('SECURITY_EMAIL', 'security@example.test');
  vi.stubGlobal('fetch', async (input: RequestInfo | URL) => {
    const { pathname } = new URL(input instanceof Request ? input.url : input);
    if (pathname.endsWith('/providers'))
      return Response.json(['youtube', 'soundcloud']);
    if (pathname.endsWith('/stats'))
      return Response.json({
        totalListeners: 42,
        totalRooms: 9,
        totalPlaylistItems: 120,
      });
    if (pathname.endsWith('/rooms/public')) {
      const rooms = ['evening', 'midnight', 'morning'].map<PublicRoomV3>(
        (id) => ({
          id,
          name: id,
          roomType: 'MUSIC',
          listenerCount: 1,
          playlistItemCount: 10,
          currentPlaylistItem: {
            id,
            sourceType: 'youtube',
            sourceId: id,
            title: 'Example track',
            thumbnailUrl: `https://example.test/${id}.jpg`,
            duration: 180,
            addedAt: '2026-01-01T00:00:00Z',
          },
        }),
      );
      return Response.json({
        rooms,
        count: rooms.length,
        total: rooms.length,
        from: 0,
        to: rooms.length,
      });
    }
    if (pathname.endsWith('/desktop/latest.json'))
      return Response.json({ version: '0.1.0' });
    return new Response(null, { status: 404 });
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

it.each(sitemapPaths)(
  'renders indexable HTML and canonical metadata for %s',
  async (path) => {
    const url = new URL(path, origin);
    const response = await build.default(new Request(url));
    expect(response.status).toBe(200);
    const html = await response.text();
    const [head] = html.split('</head>');
    expect(head.match(/<title>[^<]+<\/title>/g)).toHaveLength(1);
    expect(
      head.match(/<meta name="description" content="[^"]+"/g),
    ).toHaveLength(1);
    expect(head.match(/<link rel="canonical"/g)).toHaveLength(1);
    expect(head).toContain(`<link rel="canonical" href="${url.href}"`);
    expect(head).toContain(`<meta property="og:url" content="${url.href}"`);
    expect(head).not.toMatch(/name="robots"[^>]*noindex/i);
    expect(html.match(/<h1\b/g)).toHaveLength(1);
    if (path === '/rooms/explore') {
      const artwork = html.match(/<img [^>]*data-artwork[^>]*>/g) ?? [];
      expect(artwork).toHaveLength(3);
      expect(artwork[0]).toContain('loading="eager"');
      expect(artwork[0]).toMatch(/fetchpriority="high"/i);
      for (const image of artwork.slice(1))
        expect(image).toContain('loading="lazy"');
    }
    if (path === '/discovery/rooms' || path === '/discovery/videos') {
      expect(html.indexOf('<h2')).toBeGreaterThan(html.indexOf('<h1'));
      expect(html.indexOf('<h3')).toBeGreaterThan(html.indexOf('<h2'));
    }
    if (path !== '/' && !guides.includes(path)) return;

    const links =
      html.match(/<nav aria-label="Zoff guides"[^>]*>(.*?)<\/nav>/s)?.[1] ?? '';
    const destinations = Array.from(
      links.matchAll(/<a href="([^"]+)"/g),
      ([, href]) => new URL(href, origin).pathname,
    );
    expect(destinations).toHaveLength(6);
    expect(new Set(destinations).size).toBe(6);
    expect(destinations).not.toContain(path);
    for (const destination of destinations)
      expect(guides).toContain(destination);
    if (path === '/') {
      expect(destinations).toContain('/discovery/watching');
      expect(html).toContain('Always free');
      expect(html).toContain('aria-label="Open YouTube"');
      expect(html).toContain('aria-label="Open SoundCloud"');
    }
  },
);

it('attributes only YouTube in the Watch entry and keeps the shared home canonical', async () => {
  const response = await build.default(new Request(`${origin}/?type=watch`));
  const html = await response.text();
  expect(response.status).toBe(200);
  expect(html).toContain(`<link rel="canonical" href="${origin}/"`);
  expect(html).toContain('aria-label="Open YouTube"');
  expect(html).not.toContain('aria-label="Open SoundCloud"');
  expect(html).toContain('Always free');
});
