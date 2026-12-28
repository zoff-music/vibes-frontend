import { existsSync } from 'node:fs';
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { build } from 'esbuild';
import { nativeConstants } from './nativeTheme.ts';
import { desktopReleaseNotes } from './releaseNotes.ts';
import {
  createShellDocument,
  type DesktopFragments,
  readHeadTags,
} from './shell.ts';

interface ManifestEntry {
  file: string;
}

// Tauri embeds dist/frontend in the binary; the app's loopback server serves
// it. Platform's client build is the whole UI: no server renderer or runtime.
const frontend = path.resolve('dist/frontend');
const client = path.resolve(import.meta.dirname, '../../platform/dist/client');
await rm(frontend, { recursive: true, force: true });
await mkdir(frontend, { recursive: true });
const theme = await readFile(
  new URL(import.meta.resolve('@vibes/tailwind/base.css')),
  'utf8',
);
await writeFile('dist/native.rs', nativeConstants(theme));
await rm('dist/runtime', { recursive: true, force: true });
await rm('dist/server.mjs', { force: true });

if (existsSync(path.join(client, '.vite/manifest.json'))) {
  const manifest = JSON.parse(
    await readFile(path.join(client, '.vite/manifest.json'), 'utf8'),
  ) as Record<string, ManifestEntry>;
  // The web landing scene is never mounted in the desktop shell. Match its
  // source directory in the manifest since Vite hashes the output names.
  const webOnly = new Set(
    Object.entries(manifest)
      .filter(([key]) => /(?:^|\/)src\/assets\/night-train\//.test(key))
      .map(([, entry]) => entry.file),
  );
  // Native builds serve embedded slices directly. Omit precompressed copies.
  await cp(client, frontend, {
    recursive: true,
    filter: (source) => {
      const relative = path.relative(client, source).split(path.sep).join('/');
      return (
        !webOnly.has(relative) &&
        !relative.startsWith('.vite') &&
        !/\.(br|gz)$/.test(relative) &&
        relative !== 'index.html' &&
        relative !== 'maintenance.html'
      );
    },
  });
  const find = (pattern: RegExp) =>
    Object.entries(manifest).find(([key]) => pattern.test(key))?.[1].file;
  const stylesheet = find(/apps\/platform\/src\/index\.css$|^src\/index\.css$/);
  if (!stylesheet) throw new Error('Platform stylesheet missing from manifest');
  const font = find(/MSW98UI-Regular-latin\.woff2$/);
  const headTags = readHeadTags(
    await readFile(path.join(client, 'index.html'), 'utf8'),
  );
  if (!headTags.some((tag) => tag.startsWith('<script'))) {
    throw new Error('Platform client entry missing from index.html');
  }
  const boot = await build({
    entryPoints: ['src/boot.ts'],
    bundle: true,
    platform: 'browser',
    format: 'iife',
    minify: true,
    write: false,
  });
  const fragments: DesktopFragments = JSON.parse(
    await readFile(path.resolve(client, '../server/desktop.json'), 'utf8'),
  );
  if (!fragments.theme || !fragments.artwork || !fragments.tray) {
    throw new Error('Platform desktop markup is incomplete');
  }
  const assets = {
    bootScript: boot.outputFiles[0].text,
    fragments,
    headTags,
    stylesheet: `/${stylesheet}`,
    ...(font && { font: `/${font}` }),
  };
  await writeFile(
    path.join(frontend, 'index.html'),
    createShellDocument(assets),
  );
  await writeFile(
    path.join(frontend, 'tray.html'),
    createShellDocument({ ...assets, tray: true }),
  );
} else if (process.env.CI) {
  throw new Error('Build Platform before packaging Desktop');
} else {
  await writeFile(
    path.join(frontend, 'index.html'),
    '<!doctype html><title>Zoff</title><p>Build Platform first: pnpm --filter @vibes/platform build</p>',
  );
}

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
