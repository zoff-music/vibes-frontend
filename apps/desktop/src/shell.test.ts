import { expect, it } from 'vitest';
import { createShellDocument, readHeadTags } from './shell';

const bootScript = '  window.boot = 1;\n';
const fragments = {
  artwork: '<script>window.artwork = 1;</script>',
  theme: '<script>window.theme = 1;</script>',
  tray: '<main class="tray-player">Playback</main>',
};

const viteDocument = `<!doctype html><html><head>
<script type="module" crossorigin src="/assets/entry-abc.js"></script>
<link rel="modulepreload" crossorigin href="/assets/vendor-def.js">
<link rel="stylesheet" href="/assets/ignored.css">
<script>inline()</script>
</head><body><div id="root"></div></body></html>`;

it('keeps only the entry script and module preloads from Vite', () => {
  expect(readHeadTags(viteDocument)).toEqual([
    '<script type="module" crossorigin src="/assets/entry-abc.js"></script>',
    '<link rel="modulepreload" crossorigin href="/assets/vendor-def.js">',
  ]);
});

it('builds a client-rendered desktop document', () => {
  const html = createShellDocument({
    headTags: readHeadTags(viteDocument),
    stylesheet: '/assets/index-123.css',
    font: '/assets/font.woff2',
    fragments,
    bootScript,
  });

  expect(html.startsWith('<!doctype html>')).toBe(true);
  expect(html).toContain('data-shell="desktop"');
  expect(html).toContain('<script>window.theme = 1;</script>');
  expect(html).toContain('href="/assets/index-123.css"');
  expect(html).toContain('<link rel="preload" href="/assets/font.woff2"');
  expect(html).toContain('src="/assets/entry-abc.js"');
  // The root is empty so the client mounts without hydration; until then the
  // boot styles paint the window frame.
  expect(html).toContain('<div id="root"></div>');
  expect(html).not.toContain('<style>');
  expect(html).toContain(fragments.artwork);
  expect(html).toContain('<script>window.boot = 1;</script>');
  expect(html.indexOf('window.boot')).toBeLessThan(
    html.indexOf('window.theme'),
  );
  // The theme script runs before the stylesheet so the first paint is themed.
  expect(html.indexOf('window.theme')).toBeLessThan(
    html.indexOf('index-123.css'),
  );
});

it('omits the font preload when no font was found', () => {
  const html = createShellDocument({
    headTags: [],
    stylesheet: '/assets/index.css',
    fragments,
    bootScript,
  });
  expect(html).not.toContain('as="font"');
});

it('loads only the native tray controls and shared styles in the popover', () => {
  const html = createShellDocument({
    headTags: readHeadTags(viteDocument),
    stylesheet: '/assets/index-123.css',
    fragments,
    bootScript,
    tray: true,
  });
  expect(html).toContain(fragments.tray);
  expect(html).toContain(fragments.theme);
  expect(html).not.toContain(fragments.artwork);
  expect(html).toContain('href="/assets/index-123.css"');
  expect(html).not.toContain('modulepreload');
  expect(html).not.toContain('entry-abc.js');
  expect(html).not.toContain('#root:empty');
});
