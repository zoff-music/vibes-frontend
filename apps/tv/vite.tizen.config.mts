import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  publicDir: 'tizen',
  build: {
    target: 'chrome76',
    emptyOutDir: true,
    outDir: 'dist/tizen',
    rollupOptions: {
      input: 'tizen.html',
      output: { codeSplitting: false },
    },
  },
  plugins: [tailwindcss()],
  oxc: { jsx: { runtime: 'automatic', importSource: 'preact' } },
  resolve: {
    alias: [
      // Keep Expo networking and AppState out of the Samsung package.
      {
        find: /^@\/lib\/(api|app-visibility)$/,
        replacement: fileURLToPath(
          new URL('./src/tizen/$1.ts', import.meta.url),
        ),
      },
      {
        find: /^@\//,
        replacement: fileURLToPath(new URL('./src/', import.meta.url)),
      },
      { find: /^react$/, replacement: 'preact/compat' },
      { find: /^react-dom$/, replacement: 'preact/compat' },
      { find: /^react\/jsx-runtime$/, replacement: 'preact/jsx-runtime' },
    ],
  },
  server: {
    proxy: {
      '/api': {
        changeOrigin: true,
        target: 'https://zoff.me',
      },
    },
  },
});
