import { existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';

const root = fileURLToPath(new URL('.', import.meta.url));
const aliases = [
  { find: /^react$/, replacement: 'preact/compat' },
  { find: /^react-dom$/, replacement: 'preact/compat' },
  { find: /^react\/jsx-runtime$/, replacement: 'preact/jsx-runtime' },
];
const owners = ['apps', 'packages'].flatMap((directory) =>
  readdirSync(new URL(directory, import.meta.url))
    .filter((name) =>
      existsSync(new URL(`${directory}/${name}/package.json`, import.meta.url)),
    )
    .map((name) => `${directory}/${name}`),
);

export default defineConfig({
  test: {
    fileParallelism: true,
    // Player suites spend time observing playback; leave workers available for
    // independent suites while keeping the throttled queue benchmark isolated.
    maxWorkers: 4,
    projects: [
      ...owners.map((owner) => ({
        root,
        resolve: {
          alias: [
            ...aliases,
            { find: /^@\//, replacement: `${root}${owner}/src/` },
          ],
        },
        oxc: { jsx: { runtime: 'automatic' as const, importSource: 'preact' } },
        test: {
          name: owner.split('/')[1],
          include: [`${owner}/**/*.test.{ts,tsx}`],
          exclude: [
            '**/node_modules/**',
            'apps/admin/src/**/*.browser.test.tsx',
            'apps/desktop/src/**/*.browser.test.tsx',
            'apps/platform/src/**/*.browser.test.tsx',
            'apps/tv/src/**/*.browser.test.tsx',
            'packages/tracker/src/**/*.browser.test.tsx',
            'packages/ui/src/web/**/*.browser.test.tsx',
            '**/players/integration.test.ts',
            '**/players/live.test.ts',
            '**/route-transition.integration.test.ts',
          ],
          testTimeout: 60_000,
          hookTimeout: 30_000,
          restoreMocks: true,
          setupFiles: ['./vitest.setup.ts'],
        },
      })),
      ...(['chromium', 'webkit'] as const).map((browser) => ({
        root,
        test: {
          name: `players-${browser}`,
          include: [
            'packages/ui/tests/players/integration.test.ts',
            'packages/ui/tests/players/live.test.ts',
            'packages/ui/tests/route-transition.integration.test.ts',
          ],
          env: { PLAYER_BROWSER: browser },
          setupFiles: ['./vitest.setup.ts'],
          testTimeout: 240_000,
          hookTimeout: 30_000,
          maxConcurrency: 4,
        },
      })),
      ...[
        'apps/platform',
        'apps/admin',
        'apps/desktop',
        'packages/tracker',
      ].map((owner) => ({
        root,
        plugins: [tailwindcss()],
        optimizeDeps: {
          include: [
            'preact/test-utils',
            'preact/compat',
            ...(owner === 'apps/platform' || owner === 'apps/admin'
              ? ['@kasperrt/smolter/utils']
              : []),
          ],
          exclude: ['zustand/middleware'],
        },
        resolve: {
          alias: [
            ...aliases,
            { find: /^@\//, replacement: `${root}${owner}/src/` },
          ],
        },
        oxc: { jsx: { runtime: 'automatic' as const, importSource: 'preact' } },
        test: {
          name: `${owner.split('/')[1]}-browser`,
          include: [`${owner}/src/**/*.browser.test.tsx`],
          setupFiles: ['./vitest.setup.browser.ts'],
          browser: {
            enabled: true,
            headless: true,
            provider: playwright(),
            instances: [{ browser: 'chromium' as const }],
          },
        },
      })),
      ...owners
        .map((owner) => `./${owner}/vitest.config.mts`)
        .filter((file) => existsSync(new URL(file, import.meta.url))),
    ],
  },
});
