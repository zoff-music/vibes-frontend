import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';
import { tizenAliases } from './tizen-aliases.mts';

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
      ...tizenAliases,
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
