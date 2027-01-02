import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { build } from 'esbuild';
import { build as buildClient, type Manifest } from 'vite';
import { nativeConstants } from './nativeTheme.ts';
import { desktopReleaseNotes } from './releaseNotes.ts';
import {
  createShellDocument,
  type DesktopFragments,
  readHeadTags,
} from './shell.ts';

await mkdir('dist', { recursive: true });
const theme = await readFile(
  new URL(import.meta.resolve('@vibes/tailwind/base.css')),
  'utf8',
);
await writeFile('dist/native.rs', nativeConstants(theme));

// Render the small, static tray and pre-paint scripts once, at packaging time.
await buildClient({
  build: { ssr: 'src/fragments.tsx', outDir: 'dist/markup' },
});
const { fragments }: { fragments: DesktopFragments } = await import(
  new URL('../dist/markup/fragments.js', import.meta.url).href
);
await rm('dist/markup', { recursive: true });
const frontend = 'dist/frontend';
await buildClient({ build: { manifest: true, outDir: frontend } });
const manifest = JSON.parse(
  await readFile(`${frontend}/.vite/manifest.json`, 'utf8'),
) as Manifest;
const stylesheet = manifest['index.html']?.css?.[0];
const font = Object.entries(manifest).find(([name]) =>
  name.endsWith('MSW98UI-Regular-latin.woff2'),
)?.[1].file;
const headTags = readHeadTags(await readFile(`${frontend}/index.html`, 'utf8'));
if (!stylesheet || !headTags.some((tag) => tag.startsWith('<script'))) {
  throw new Error('Missing desktop client entry or styles');
}
await rm(`${frontend}/.vite`, { recursive: true });
const boot = await build({
  entryPoints: ['src/boot.ts'],
  bundle: true,
  platform: 'browser',
  format: 'iife',
  minify: true,
  write: false,
});
const assets = {
  bootScript: boot.outputFiles[0].text,
  fragments,
  headTags,
  stylesheet: `/${stylesheet}`,
  ...(font && { font: `/${font}` }),
};
await writeFile(`${frontend}/index.html`, createShellDocument(assets));
await writeFile(
  `${frontend}/tray.html`,
  createShellDocument({ ...assets, tray: true }),
);

await build({
  entryPoints: ['src/bridge.ts', 'src/tray.ts'],
  bundle: true,
  platform: 'browser',
  format: 'iife',
  minify: true,
  outdir: 'dist',
  define: {
    __ZOFF_RELEASE_NOTES__: JSON.stringify(desktopReleaseNotes()),
  },
});
