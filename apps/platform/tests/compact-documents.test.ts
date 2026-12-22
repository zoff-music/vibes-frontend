import { readFile } from 'node:fs/promises';
import {
  type RouteAssets,
  routePreloads,
} from '@kasperrt/smolter/utils/assets';
import type { Manifest } from 'vite';
import { afterEach, expect, it, vi } from 'vitest';
import { build } from './build';

const origin = 'https://zoff.me';
const documentRequest = (path: string) =>
  new Request(new URL(path, origin), {
    headers: { Cookie: 'session=listener; remote_session=controller' },
  });

afterEach(() => vi.unstubAllGlobals());

it('preserves pairing parameters and renders the controller without looking up the listening session', async () => {
  const requests = vi.fn(async () => new Response(null, { status: 404 }));
  vi.stubGlobal('fetch', requests);
  const redirect = await build.default(
    documentRequest('/remotes?remoteId=demo&pair=token'),
  );
  expect(redirect.status).toBe(302);
  expect(redirect.headers.get('location')).toBe(
    '/remotes/join?remoteId=demo&pair=token',
  );

  const response = await build.default(documentRequest('/remotes/join'));
  expect(response.status).toBe(200);
  const html = await response.text();
  expect(html).toContain('data-surface="remote"');
  expect(html).toContain('id="pair-heading"');
  const beforeStylesheet = html.slice(0, html.indexOf('rel="stylesheet"'));
  expect(beforeStylesheet).toMatch(
    /@view-transition\s*\{\s*navigation:\s*auto/,
  );
  expect(beforeStylesheet).toMatch(
    /prefers-reduced-motion:\s*reduce\)\s*\{\s*@view-transition\s*\{\s*navigation:\s*none/,
  );
  for (const path of [
    '/discovery/apps',
    '/rooms/explore',
    '/remotes/join',
    '/remotes/join/settings/device',
  ]) {
    expect(html).toContain(`href="${origin}${path}"`);
  }
  expect(html).toContain('noindex, nofollow');
  expect(html).not.toContain('remoteStatus');
  expect(requests).not.toHaveBeenCalled();
});

it.each(['/remotes/demo', '/remotes/demo/settings/device'])(
  'only loads the selected controller and an explicitly requested profile for %s',
  async (path) => {
    const requests: Request[] = [];
    vi.stubGlobal(
      'fetch',
      async (input: RequestInfo | URL, init?: RequestInit) => {
        const request = new Request(input, init);
        requests.push(request);
        return new Response(null, { status: 404 });
      },
    );
    const response = await build.default(documentRequest(path));
    expect(response.status).toBe(200);
    expect(await response.text()).toContain('data-surface="remote"');
    const expected = ['/api/v2/remotes/demo'];
    if (path.endsWith('/settings/device')) expected.unshift('/api/v1/sessions');
    expect(
      requests.map((request) => new URL(request.url).pathname).sort(),
    ).toEqual(expected);
    expect(
      requests
        .find((request) => request.url.endsWith('/remotes/demo'))
        ?.headers.get('x-zoff-remote-id'),
    ).toBe('demo');
  },
);

it('isolates embedded requests, including when a host sends no referrer', async () => {
  const requests: Request[] = [];
  vi.stubGlobal(
    'fetch',
    async (input: RequestInfo | URL, init?: RequestInit) => {
      requests.push(new Request(input, init));
      return new Response(null, { status: 404 });
    },
  );
  const response = await build.default(
    documentRequest('/embed/lounge?theme=dark'),
  );
  expect(response.status).toBe(404);
  const html = await response.text();
  expect(html).toContain('data-surface="embed"');
  expect(html).not.toContain('@view-transition');
  expect(html).toContain('Room unavailable');
  expect(html).toContain('content="dark"');
  expect(html).not.toContain('remoteStatus');
  expect(html).not.toContain('as="font"');
  expect(
    requests.map((request) => new URL(request.url).pathname).sort(),
  ).toEqual([
    '/api/v1/providers',
    '/api/v2/rooms/lounge',
    '/api/v2/rooms/lounge/states',
    '/api/v3/rooms/lounge/items',
  ]);
  const queue = requests.find((request) => request.url.includes('/items?'));
  expect(
    Object.fromEntries(new URL(queue?.url ?? origin).searchParams),
  ).toEqual({
    from: '1',
    to: '8',
    excludeCurrent: 'true',
  });
  for (const { headers } of requests) {
    expect(headers.get('x-zoff-embed')).toBe('true');
    expect(headers.get('cookie')).toContain('session=listener');
  }
});

it.each([
  ['playlist=false', '/api/v3/rooms/lounge/items'],
  ['player=false', '/api/v1/providers'],
])('skips unused embed data for %s', async (options, unused) => {
  const paths: string[] = [];
  vi.stubGlobal(
    'fetch',
    async (input: RequestInfo | URL, init?: RequestInit) => {
      paths.push(new URL(new Request(input, init).url).pathname);
      return new Response(null, { status: 404 });
    },
  );
  await build.default(documentRequest(`/embed/lounge?${options}`));
  expect(paths).toContain('/api/v2/rooms/lounge');
  expect(paths).not.toContain(unused);
});

it.each([
  '/embed',
  '/embed/',
  '/embed/a/b',
  '/embed/a%2fb',
  '/embed/%XX',
  '/remotes/a/b',
])(
  'keeps invalid compact URLs out of the listening root at %s',
  async (path) => {
    const requests = vi.fn(async () => new Response(null, { status: 404 }));
    vi.stubGlobal('fetch', requests);
    const response = await build.default(documentRequest(path));
    expect(response.status).toBe(404);
    expect(await response.text()).toContain(
      path.startsWith('/embed')
        ? 'data-surface="embed"'
        : 'data-surface="remote"',
    );
    expect(requests).not.toHaveBeenCalled();
  },
);

it('disconnects only the controller and rejects cross-origin disconnects', async () => {
  const disconnect = (source: string) =>
    build.default(
      new Request(`${origin}/remotes/disconnect`, {
        method: 'POST',
        headers: { Origin: source },
      }),
    );
  const denied = await disconnect('https://other.example');
  expect(denied.status).toBe(403);
  expect(denied.headers.has('set-cookie')).toBe(false);
  const response = await disconnect(origin);
  expect(response.headers.get('location')).toBe('/remotes/join');
  expect(response.headers.getSetCookie()).toEqual([
    expect.stringMatching(/^remote_session=; .*Max-Age=0/),
  ]);
});

async function artifact<T>(name: string): Promise<T> {
  return JSON.parse(
    await readFile(
      new URL(`../dist/client/.vite/${name}.json`, import.meta.url),
      'utf8',
    ),
  );
}

it('keeps the listening shell and its preloads out of both compact documents', async () => {
  const [manifest, routes, { chunks }] = await Promise.all([
    artifact<Manifest>('manifest'),
    artifact<RouteAssets[]>('route-assets'),
    artifact<{ chunks: Record<string, string[]> }>('browser-modules'),
  ]);
  const platform = build.documentAssets('/');
  const modules = (path: string) => {
    const { clientModule, routePath } = build.documentAssets(path);
    const files = new Set<string>();
    function add(key: string) {
      const chunk = manifest[key];
      if (files.has(chunk.file)) return;
      files.add(chunk.file);
      for (const imported of chunk.imports ?? []) add(imported);
    }
    add('index.html');
    add(clientModule);
    const links = routePreloads(routes, routePath, '/');
    for (const [, file] of links.matchAll(/<\/(.+?)>; rel=modulepreload/g))
      files.add(file);
    return [...files].flatMap((file) => chunks[file]).join('\n');
  };
  const main = modules('/');
  expect(main).toContain('/persistentPlayerStore.ts');
  expect(main).toContain('/autoRejoinStore.ts');
  expect(main).not.toMatch(/\/(EmbedRoot|RemoteRoot)\.tsx/);
  for (const path of [
    '/embed/lounge',
    '/remotes/join',
    '/remotes/demo',
    '/remotes/demo/settings/device',
    '/remotes/join/settings/device',
  ]) {
    const assets = build.documentAssets(path);
    const loaded = modules(path);
    const embed = path.startsWith('/embed');
    expect(loaded).toContain(embed ? '/EmbedRoot.tsx' : '/RemoteRoot.tsx');
    expect(loaded).toContain(embed ? '/routes/embed.$/' : '/routes/remotes_');
    expect(loaded).not.toContain(embed ? '/RemoteRoot.tsx' : '/EmbedRoot.tsx');
    expect(loaded).not.toMatch(
      /\/(App|root|DesktopDocument|FloatingPlayer|PersistentPlayerFrame|RemoteControlProvider)\.tsx\b/,
    );
    expect(loaded).not.toMatch(
      /\/(persistentPlayerStore|autoRejoinStore|roomReminder|desktopStart|browserAnalytics|platform\.client)\.ts\b/,
    );
    expect(loaded).not.toContain('/jsqr/');
    if (embed) {
      expect(loaded).toContain('/queue/EmbedItem.tsx');
      expect(assets.preloads.join(' ')).not.toContain('as=font');
      expect(loaded).not.toMatch(
        /\/(framer-motion|motion-dom)\/|\/(MotionProvider|QueueItem|QueueList|VideoPlayer|SoundCloudPlayer|player-source)\.tsx\b|\/useMediaSession\.ts\b/,
      );
    }
    if (!embed) {
      expect(loaded).toContain('/components/seo/SiteHeader.tsx');
      expect(loaded).not.toMatch(
        /\/(ProfileSettingsModal|WebSettings|DesktopPreferences)\.tsx\b/,
      );
    }
    if (path === '/remotes/join')
      expect(loaded).not.toMatch(/\/(room|playback|queue)Store\.ts/);
    const styles = assets.preloads.filter((link) => link.includes('as=style'));
    expect(styles).toHaveLength(1);
    expect(platform.preloads).not.toContain(styles[0]);
    expect(assets.preloads.join(' ')).not.toContain('ytimg.com');
  }
  for (const path of ['/embedded', '/remotes2', '/resources/remotes']) {
    expect(build.documentAssets(path).clientModule).toBe(platform.clientModule);
  }
});
