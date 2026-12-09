import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { cp, mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { build } from 'esbuild';
import { bundleNodeRuntime } from './nodeRuntime.ts';

await mkdir('dist/frontend', { recursive: true });
await writeFile(
  'dist/frontend/index.html',
  '<!doctype html><title>Zoff</title>',
);
// Every bundle carries its runtime; no checkout or system Node is needed.
await rm('dist/runtime', { recursive: true, force: true });
await mkdir('dist/runtime', { recursive: true });
await bundleNodeRuntime('dist/runtime');
const platformDist = path.resolve(import.meta.dirname, '../../platform/dist');
if (existsSync(path.join(platformDist, 'server/index.js'))) {
  await build({
    entryPoints: [path.join(platformDist, 'server/index.js')],
    bundle: true,
    platform: 'node',
    format: 'esm',
    banner: {
      js: "import { createRequire as __zoffCreateRequire } from 'node:module'; const require = __zoffCreateRequire(import.meta.url);",
    },
    outfile: 'dist/runtime/platform/server/index.js',
  });
  await cp(path.join(platformDist, 'client'), 'dist/runtime/platform/client', {
    recursive: true,
  });
} else if (process.env.CI) {
  throw new Error('Build Platform before packaging Desktop');
}
await build({
  entryPoints: ['src/sidecar.ts'],
  bundle: true,
  platform: 'node',
  format: 'esm',
  outfile: 'dist/server.mjs',
});
await build({
  entryPoints: ['src/bridge.ts'],
  bundle: true,
  platform: 'browser',
  format: 'iife',
  outfile: 'dist/bridge.js',
  define: {
    __ZOFF_UPDATES_ENABLED__: JSON.stringify(
      process.env.ZOFF_DESKTOP_RELEASE === '1',
    ),
  },
});

if (process.platform === 'darwin' && process.env.APPLE_SIGNING_IDENTITY) {
  execFileSync(
    'codesign',
    [
      '--force',
      '--options',
      'runtime',
      '--timestamp',
      '--entitlements',
      'resources/node-entitlements.plist',
      '--sign',
      process.env.APPLE_SIGNING_IDENTITY,
      'dist/runtime/node',
    ],
    { stdio: 'inherit' },
  );
}
