import { expect, it } from 'vitest';
import { createShellDocument, readHeadTags } from './shell';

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
    themeScript: '  window.theme = 1;\n',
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
  expect(html).toContain('#root:empty{');
  // The theme script runs before the stylesheet so the first paint is themed.
  expect(html.indexOf('window.theme')).toBeLessThan(
    html.indexOf('index-123.css'),
  );
});

it('omits the font preload when no font was found', () => {
  const html = createShellDocument({
    headTags: [],
    stylesheet: '/assets/index.css',
    themeScript: '',
  });
  expect(html).not.toContain('as="font"');
});
