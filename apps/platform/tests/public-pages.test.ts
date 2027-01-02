import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import type { PublicRoomV3 } from '@vibes/models';
import { createCriticalCss } from '@vibes/serve/critical-css';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { sitemapPaths } from '../src/routes/sitemap[.]xml/utils/paths';
import { tvPlayStoreUrl } from '../src/seo/metadata';
import { productPages } from '../src/seo/productPages';
import { watchPages } from '../src/seo/watchPages';
import { build } from './build';

const origin = 'https://zoff.me';
const guides = sitemapPaths.filter((path) => path.startsWith('/discovery/'));

function pageLinks(html: string, path: string) {
  return Array.from(
    html.matchAll(/<a\b[^>]*\bhref="([^"]+)"/g),
    ([, href]) => new URL(href.replaceAll('&amp;', '&'), origin + path).href,
  );
}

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
      return Response.json({
        version: '0.1.27',
        extensions: {
          raycast: {
            url: 'https://assets.zoff.me/desktop/v0.1.27/Zoff-Raycast.rayext',
            signature: 'signed',
          },
        },
      });
    return new Response(null, { status: 404 });
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

it('includes the phone field size before the room name receives autofocus', async () => {
  vi.stubEnv('NODE_ENV', 'production');
  vi.stubEnv('CRITICAL_CSS', 'true');
  const request = new Request(new URL('/rooms/create', origin));
  const inline = createCriticalCss({
    clientDir: fileURLToPath(new URL('../dist/client/', import.meta.url)),
    enabled: true,
  });
  const response = await inline(await build.default(request), request);
  const html = await response.text();
  const critical = html.match(
    /<style id="critical-css">([\s\S]*?)<\/style>/,
  )?.[1];
  expect(html).toMatch(/<input[^>]*autofocus/i);
  expect(html).not.toMatch(/user-scalable=no|maximum-scale=1/);
  expect(critical).toMatch(
    /input:not\([^{]+\{[^}]*font-size:max\(16px,\s*1rem\)/,
  );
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
      expect(html).toContain('Explore public music and watch rooms');
      expect(pageLinks(html, path)).toContain(`${origin}/rooms/create`);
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
      expect(pageLinks(html, path)).toContain(`${origin}/rooms/create`);
      expect(pageLinks(html, path)).toContain(
        `${origin}/rooms/create?type=watch`,
      );
      expect(html).toContain(
        'aria-label="Listen to music and watch videos together."',
      );
      expect(html).toContain('aria-label="How to listen or watch together"');
      expect(html).toMatch(
        /<section[^>]*aria-labelledby="home-rooms-heading"[^>]*data-nosnippet[^>]*>.*?Example track/s,
      );
      expect(destinations).toContain('/discovery/watching');
      expect(html).toContain('Always free');
      expect(html).toContain('aria-label="Open YouTube"');
      expect(html).toContain('aria-label="Open SoundCloud"');
    }
  },
);

it('publishes four distinct sharing images with matching descriptions and dimensions', async () => {
  const cards = new Set<string>();
  for (const [paths, label] of [
    [['/', '/faq', '/rooms/explore'], 'Zoff.me'],
    [['/discovery/apps'], 'Zoff apps'],
    [
      [
        '/rooms/create',
        '/discovery/listening',
        '/discovery/queue',
        '/discovery/rooms',
      ],
      'Listen to music together',
    ],
    [
      [
        '/rooms/create?type=watch',
        '/discovery/watching',
        '/discovery/cinema',
        '/discovery/videos',
      ],
      'Watch YouTube together',
    ],
  ] as const) {
    const group = new Set<string>();
    for (const path of paths) {
      const html = await (
        await build.default(new Request(origin + path))
      ).text();
      const image =
        html.match(/property="og:image" content="([^"]+)"/)?.[1] ?? '';
      const alt =
        html.match(/property="og:image:alt" content="([^"]+)"/)?.[1] ?? '';
      expect(image).toMatch(/^https:\/\/.+\.png$/);
      expect(alt).toContain(label);
      expect(html).toContain(`name="twitter:image" content="${image}"`);
      expect(html).toContain(`name="twitter:image:alt" content="${alt}"`);
      expect(html).toContain('property="og:image:width" content="1200"');
      expect(html).toContain('property="og:image:height" content="630"');
      group.add(image);
    }
    expect(group.size).toBe(1);
    for (const image of group) {
      cards.add(image);
      const filename = new URL(image).pathname.split('/').pop();
      const png = await readFile(
        new URL(`../dist/client/assets/${filename}`, import.meta.url),
      );
      expect(png.toString('ascii', 1, 4)).toBe('PNG');
      expect(png.readUInt32BE(16)).toBe(1200);
      expect(png.readUInt32BE(20)).toBe(630);
    }
  }
  expect(cards.size).toBe(4);
});

it('attributes only YouTube in the Watch entry and keeps the shared home canonical', async () => {
  const response = await build.default(new Request(`${origin}/?type=watch`));
  const html = await response.text();
  expect(response.status).toBe(200);
  expect(html).toContain(`<link rel="canonical" href="${origin}/"`);
  expect(html).toContain(
    'aria-label="Listen to music and watch videos together."',
  );
  expect(html).toContain('aria-label="How to listen or watch together"');
  expect(pageLinks(html, '/')).toContain(`${origin}/rooms/create`);
  expect(pageLinks(html, '/')).toContain(`${origin}/rooms/create?type=watch`);
  expect(html).toContain('aria-label="Open YouTube"');
  expect(html).not.toContain('aria-label="Open SoundCloud"');
  expect(html).toContain('Always free');
});

it.each([
  ['/discover/listen-together', '/discovery/listening'],
  ['/discover/shared-music-queue', '/discovery/queue'],
  ['/discover/music-room', '/discovery/rooms'],
  ['/discover/apps', '/discovery/apps'],
  ['/discover/tv', '/discovery/apps#tv-and-cast'],
  ['/discovery/tvs', '/discovery/apps#tv-and-cast'],
  ['/discovery/watch-together', '/discovery/watching'],
  ['/discovery/watch-party', '/discovery/cinema'],
  ['/discovery/watch-queue', '/discovery/videos'],
  ['/discover/party-music', '/discovery/queue#party-requests'],
  ['/discovery/parties', '/discovery/queue#party-requests'],
])(
  'permanently redirects %s in one hop and preserves the query',
  async (from, to) => {
    const query = '?from=old%20link&list=a&list=b';
    const destination = new URL(to, origin);
    const response = await build.default(new Request(origin + from + query));
    expect(response.status).toBe(301);
    expect(response.headers.get('location')).toBe(
      destination.pathname + query + destination.hash,
    );
    expect(sitemapPaths).toContain(destination.pathname);
    const target = await build.default(new Request(destination));
    expect(target.status).toBe(200);
    if (destination.hash)
      expect(await target.text()).toContain(
        `id="${destination.hash.slice(1)}"`,
      );
  },
);

it.each([
  '/discover/missing',
  '/discovery/parties/more',
  '/some-room/watch-queue',
])('leaves unrelated missing paths at 404 for %s', async (path) => {
  const response = await build.default(new Request(origin + path));
  expect(response.status).toBe(404);
  expect(response.headers.has('location')).toBe(false);
});

it.each([
  ['/rooms/create?name=test&ref=home', '/rooms/create', false],
  ['/rooms/create?name=test&type=watch', '/rooms/create?type=watch', false],
  ['/rooms/explore?type=watch', '/rooms/explore', false],
  ['/rooms/explore?type=music', '/rooms/explore', false],
  ['/rooms/explore?type=watch&q=test', '/rooms/explore', true],
  ['/rooms/explore?live=true', '/rooms/explore', true],
  ['/rooms/explore?from=0', '/rooms/explore', true],
] as const)(
  'consolidates %s without changing the selected room type',
  async (path, canonical, excluded) => {
    const response = await build.default(new Request(origin + path));
    const html = await response.text();
    expect(response.status).toBe(200);
    expect(html).toContain(
      `<link rel="canonical" href="${origin}${canonical}"`,
    );
    expect(/name="robots"[^>]*noindex/i.test(html)).toBe(excluded);
    if (path.includes('type=watch')) {
      expect(html).toContain(
        path.startsWith('/rooms/create')
          ? 'Create a watch room'
          : 'Explore public YouTube watch rooms',
      );
    }
  },
);

it.each([...productPages, ...watchPages])(
  'keeps setup instructions out of FAQ markup on $slug',
  async (guide) => {
    const response = await build.default(
      new Request(`${origin}/discovery/${guide.slug}`),
    );
    const html = await response.text();
    const graph = html.match(
      /<script type="application\/ld\+json">([^<]+)<\/script>/,
    )?.[1];
    expect(graph).toBeDefined();
    const entries: { '@type': string; mainEntity?: unknown }[] = JSON.parse(
      graph ?? '{}',
    )['@graph'];
    expect(
      entries.find((node) => node['@type'] === 'FAQPage')?.mainEntity,
    ).toEqual(
      guide.questions.map(({ title, body }) => ({
        '@type': 'Question',
        name: title,
        acceptedAnswer: { '@type': 'Answer', text: body },
      })),
    );
  },
);

it.each([
  ['/discovery/listening', '/discovery/apps#mobile-apps'],
  ['/discovery/listening', '/discovery/apps#remote'],
  ['/discovery/watching', '/discovery/videos'],
  ['/discovery/cinema', '/discovery/apps#tv-and-cast'],
  ['/discovery/apps', tvPlayStoreUrl],
  [
    '/discovery/apps',
    'https://assets.zoff.me/desktop/v0.1.27/Zoff-Raycast.rayext',
  ],
  ['/discovery/apps', '/remotes/join'],
  ['/faq', '/discovery/videos'],
  ['/faq', '/discovery/queue#party-requests'],
])('links %s directly to %s before hydration', async (path, target) => {
  const html = await (await build.default(new Request(origin + path))).text();
  expect(pageLinks(html, path)).toContain(new URL(target, origin).href);
});

it.each(['/callback', '/remotes/join'])(
  'excludes the operational page %s from search',
  async (path) => {
    const response = await build.default(new Request(origin + path));
    expect(await response.text()).toMatch(/name="robots"[^>]*noindex/);
  },
);

it('allows noindex discovery but protects callback parameters and remote sessions', async () => {
  const text = await (
    await build.default(new Request(`${origin}/robots.txt`))
  ).text();
  expect(text).toContain('Disallow: /callback?\n');
  expect(text).toContain('Disallow: /remotes/\nAllow: /remotes/join$');
});

it('presents the listening guide, steps and primary action without JavaScript', async () => {
  const text = await (
    await build.default(new Request(`${origin}/discovery/listening`))
  ).text();
  expect(text).toContain(
    '<title>Listen to Music Together Online for Free | Zoff</title>',
  );
  expect(text).toMatch(/<h2[^>]*>How to share music with friends online<\/h2>/);
  expect(text).toMatch(
    /<a[^>]*data-measure="primary"[^>]*>Start listening together/,
  );
});

it.each([
  ['a', 'control'],
  ['b', 'shortcut'],
] as const)(
  'sends one stable room submit for %s on documents and navigations',
  async (bucket, variant) => {
    const request = () =>
      new Request(`${origin}/rooms/create`, {
        headers: { cookie: `theme=auto; zoff_start_v1=${bucket}` },
      });
    const response = await build.default(request());
    const html = await response.text();
    const migrated = response.headers.get('Set-Cookie')?.split(';')[0];
    expect(migrated).toMatch(/^__Host-zoff_group=(10|[1-9])$/);
    expect(response.headers.get('Cache-Control')).toContain('no-store');
    expect(html).toContain(`data-start-variant="${variant}"`);
    expect(html.match(/data-measure="submit"/g)).toHaveLength(1);
    expect(
      html.indexOf('data-measure="submit"') <
        html.indexOf('data-measure="password"'),
    ).toBe(bucket === 'b');
    const data = await build.handleDataRequest(
      new Request(`${origin}/rooms/create?type=music`, {
        headers: { cookie: migrated ?? '' },
      }),
    );
    expect(data.headers.has('Set-Cookie')).toBe(false);
    expect(data.headers.get('Cache-Control')).toContain('no-store');
    expect(await data.json()).toMatchObject({
      startVariant: variant,
      providers: ['youtube', 'soundcloud'],
    });
  },
);

it('assigns at the server on the first request and skips the cookie for privacy signals', async () => {
  const request = new Request(`${origin}/rooms/create`);
  const response = await build.default(request);
  const cookie = response.headers.get('Set-Cookie');
  expect(cookie).toMatch(
    /^__Host-zoff_group=(10|[1-9]); Path=\/; Max-Age=15552000; HttpOnly; SameSite=Lax; Secure$/,
  );
  const html = await response.text();
  const returning = await build.handleDataRequest(
    new Request(`${origin}/rooms/create`, {
      headers: { cookie: cookie?.split(';')[0] ?? '' },
    }),
  );
  const loaded = await returning.json();
  expect(loaded.startVariant).toMatch(/^(control|shortcut)$/);
  expect(html).toContain(`data-start-variant="${loaded.startVariant}"`);
  expect(html).not.toContain('__Host-zoff_group');
  expect(returning.headers.has('Set-Cookie')).toBe(false);
  const optedOut = await build.handleDataRequest(
    new Request(`${origin}/rooms/create`, { headers: { 'Sec-GPC': '1' } }),
  );
  expect(optedOut.headers.has('Set-Cookie')).toBe(false);
  expect(await optedOut.json()).toMatchObject({ startVariant: '' });
});

it('renders a ranked preview on Home and paginates only on the Rooms page', async () => {
  const apiOrigin = 'https://preview-api.example.test';
  vi.stubEnv('VITE_API_URL_INTERNAL', apiOrigin);
  const rooms = Array.from(
    { length: 27 },
    (_, index): PublicRoomV3 => ({
      id: `rank-${index}`,
      name: `Rank ${index}`,
      roomType: 'MUSIC',
      listenerCount: 50 - index,
      playlistItemCount: 5,
    }),
  );
  const ranges: string[] = [];
  const fallback = globalThis.fetch;
  vi.stubGlobal(
    'fetch',
    async (input: RequestInfo | URL, options?: RequestInit) => {
      const url = new URL(input instanceof Request ? input.url : input);
      if (!url.pathname.endsWith('/rooms/public'))
        return fallback(input, options);
      const from = Number(url.searchParams.get('from'));
      const to = Number(url.searchParams.get('to'));
      ranges.push(`${from}-${to}`);
      const visible = rooms.slice(from, to + 1);
      return Response.json({
        rooms: visible,
        from,
        to,
        count: visible.length,
        total: rooms.length,
      });
    },
  );
  const home = await (
    await build.default(new Request(`${origin}/?from=12`))
  ).text();
  expect(ranges).toEqual(['0-5']);
  expect(
    pageLinks(home, '/').filter((link) => link.startsWith(`${origin}/rank-`)),
  ).toEqual(rooms.slice(0, 6).map(({ id }) => `${origin}/${id}`));
  expect(home).toContain('aria-label="See all rooms"');
  expect(home).not.toContain('aria-label="Room pages"');
  const path = '/rooms/explore?from=12';
  const explore = await (
    await build.default(new Request(origin + path))
  ).text();
  expect(ranges).toEqual(['0-5', '12-23']);
  expect(explore).toContain('aria-label="Public room pages"');
  expect(pageLinks(explore, path)).toContain(`${origin}/rooms/explore?from=24`);
});

it('requests six saved summaries on Home and a full first page on Rooms', async () => {
  const ids = Array.from({ length: 25 }, (_, index) => `saved-${index}`);
  const cookie = [
    `zoff-room-library=${ids.map((id) => `rf:${id}`).join('|')}`,
    'zoff-room-tab-music=favourites',
    'zoff-room-tab-explore=favourites',
  ].join('; ');
  const requests: string[][] = [];
  const fallback = globalThis.fetch;
  vi.stubGlobal(
    'fetch',
    async (input: RequestInfo | URL, options?: RequestInit) => {
      const url = new URL(input instanceof Request ? input.url : input);
      if (!url.pathname.endsWith('/rooms')) return fallback(input, options);
      const selected = url.searchParams.get('ids')?.split(',') ?? [];
      requests.push(selected);
      const rooms = selected.map(
        (id): PublicRoomV3 => ({
          id,
          name: id,
          roomType: 'MUSIC',
          listenerCount: 3,
          playlistItemCount: 4,
        }),
      );
      return Response.json({
        rooms,
        from: 0,
        to: rooms.length - 1,
        total: rooms.length,
        count: rooms.length,
      });
    },
  );
  const render = async (path: string) =>
    (
      await build.default(new Request(origin + path, { headers: { cookie } }))
    ).text();
  const home = await render('/');
  expect(requests).toEqual([ids.slice(0, 6)]);
  expect(pageLinks(home, '/')).toContain(`${origin}/saved-5`);
  expect(pageLinks(home, '/')).not.toContain(`${origin}/saved-6`);
  expect(home).not.toContain('aria-label="Room pages"');
  const explore = await render('/rooms/explore');
  expect(requests).toEqual([ids.slice(0, 6), ids.slice(0, 12)]);
  expect(pageLinks(explore, '/rooms/explore')).toContain(`${origin}/saved-11`);
  expect(explore).toContain('aria-label="Room pages"');
});

it('sets the group on first client navigation and reuses it for a full reload', async () => {
  const url = `${origin}/rooms/create`;
  const navigation = await build.handleDataRequest(new Request(url));
  const group = navigation.headers.get('Set-Cookie')?.split(';')[0];
  expect(group).toMatch(/^__Host-zoff_group=(10|[1-9])$/);
  expect(navigation.headers.get('Cache-Control')).toContain('no-store');
  const { startVariant } = await navigation.json();
  expect(startVariant).toMatch(/^(control|shortcut)$/);
  const document = await build.default(
    new Request(url, { headers: { cookie: group ?? '' } }),
  );
  expect(document.headers.has('Set-Cookie')).toBe(false);
  expect(await document.text()).toContain(
    `data-start-variant="${startVariant}"`,
  );
});
