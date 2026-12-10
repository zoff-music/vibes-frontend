import { existsSync } from 'node:fs';
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { build } from 'esbuild';
import { desktopReleaseNotes } from './releaseNotes.ts';
import { createShellDocument, readHeadTags } from './shell.ts';

interface ManifestEntry {
  file: string;
}

// Tauri embeds dist/frontend in the binary; the app's loopback server serves
// it. Platform's client build is the whole UI: no server renderer or runtime.
const frontend = path.resolve('dist/frontend');
const client = path.resolve(import.meta.dirname, '../../platform/dist/client');
await rm(frontend, { recursive: true, force: true });
await mkdir(frontend, { recursive: true });
await rm('dist/runtime', { recursive: true, force: true });
await rm('dist/server.mjs', { force: true });

if (existsSync(path.join(client, '.vite/manifest.json'))) {
  // Tauri compresses embedded files itself; skip the web's precompressed copies.
  await cp(client, frontend, {
    recursive: true,
    filter: (source) => {
      const relative = path.relative(client, source);
      return (
        !relative.startsWith('.vite') &&
        !/\.(br|gz)$/.test(relative) &&
        relative !== 'index.html' &&
        relative !== 'maintenance.html'
      );
    },
  });
  const manifest = JSON.parse(
    await readFile(path.join(client, '.vite/manifest.json'), 'utf8'),
  ) as Record<string, ManifestEntry>;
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
  await writeFile(
    path.join(frontend, 'index.html'),
    createShellDocument({
      headTags,
      stylesheet: `/${stylesheet}`,
      ...(font && { font: `/${font}` }),
      themeScript: await readFile(
        path.resolve(
          import.meta.dirname,
          '../../../packages/ui/src/web/theme-init.js',
        ),
        'utf8',
      ),
    }),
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
  entryPoints: ['src/bridge.ts'],
  bundle: true,
  platform: 'browser',
  format: 'iife',
  minify: true,
  outfile: 'dist/bridge.js',
  define: {
    __ZOFF_UPDATES_ENABLED__: JSON.stringify(
      process.env.ZOFF_DESKTOP_RELEASE === '1',
    ),
    __ZOFF_RELEASE_NOTES__: JSON.stringify(desktopReleaseNotes()),
  },
});
