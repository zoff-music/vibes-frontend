import tailwindcss from '@tailwindcss/vite';
import { emojiCatalogue } from '@vibes/ui/scripts/emoji-catalogue';
import { defineConfig, type Plugin } from 'vite';

function desktopBundle(): Plugin {
  return {
    name: 'desktop-bundle',
    generateBundle(_, output) {
      for (const chunk of Object.values(output)) {
        if (chunk.type !== 'chunk') continue;
        for (const [id, info] of Object.entries(chunk.modules)) {
          if (
            info.renderedLength &&
            /\/node_modules\/(?:@kasperrt\/smolter|react|react-dom)\//.test(id)
          ) {
            this.error(`Unexpected desktop runtime: ${id}`);
          }
        }
      }
    },
  };
}

const emoji = emojiCatalogue();

export default defineConfig(({ isSsrBuild }) => ({
  plugins: isSsrBuild ? [] : [tailwindcss(), desktopBundle()],
  resolve: {
    alias: [
      { find: emoji.source, replacement: emoji.file },
      { find: 'react-dom/test-utils', replacement: 'preact/test-utils' },
      { find: 'react/jsx-runtime', replacement: 'preact/jsx-runtime' },
      { find: 'react/jsx-dev-runtime', replacement: 'preact/jsx-dev-runtime' },
      { find: 'react-dom', replacement: 'preact/compat' },
      { find: 'react', replacement: 'preact/compat' },
    ],
    dedupe: ['preact'],
  },
  ssr: { noExternal: true },
  define: {
    'process.env.NODE_ENV': JSON.stringify('production'),
    'import.meta.env.VITE_FRONTEND_URL': JSON.stringify('https://zoff.me'),
  },
  build: {
    assetsInlineLimit: 0,
    rollupOptions: {
      onLog(level, log, handler) {
        if (
          log.code === 'MODULE_LEVEL_DIRECTIVE' &&
          log.message.includes('"use client"')
        )
          return;
        handler(level, log);
      },
    },
  },
}));
