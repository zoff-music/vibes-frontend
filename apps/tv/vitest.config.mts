import { fileURLToPath } from 'node:url';
import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';
import tizen from './vite.tizen.config.mts';

export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  plugins: tizen.plugins,
  resolve: tizen.resolve,
  oxc: tizen.oxc,
  optimizeDeps: {
    entries: ['src/tizen/*.browser.test.tsx'],
    include: ['preact/test-utils', 'preact/compat', 'qrcode'],
    exclude: ['zustand/middleware'],
  },
  test: {
    name: 'tv-browser',
    sequence: { groupOrder: 2 },
    include: ['src/tizen/**/*.browser.test.tsx'],
    setupFiles: ['../../packages/shared/tests/setup.browser.ts'],
    browser: {
      enabled: true,
      headless: true,
      provider: playwright(),
      instances: [{ browser: 'chromium' }],
    },
  },
});
