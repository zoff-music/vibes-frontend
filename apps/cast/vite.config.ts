import path from 'node:path';
import { fileURLToPath } from 'node:url';
import postcssCascadeLayers from '@csstools/postcss-cascade-layers';
import tailwindcss from '@tailwindcss/vite';
import { assetBase } from '@vibes/serve/assets';
import { precompressAssets } from '@vibes/serve/precompress';
import { applicationPlugins } from '@vibes/serve/vite';
import legacy from '@vitejs/plugin-legacy';

import { defineConfig, loadEnv, normalizePath, type PluginOption } from 'vite';

const plugins: PluginOption[] = [
  tailwindcss(),
  {
    name: 'cast-font-preload',
    transformIndexHtml: {
      order: 'pre',
      handler(html, { filename, server }) {
        // Vite rewrites file paths in HTML but leaves bare package names untouched.
        const font = fileURLToPath(
          import.meta.resolve(
            '@vibes/ui/shared/fonts/MSW98UI-Regular-latin.woff2',
          ),
        );
        const href = server
          ? `/@fs/${normalizePath(font)}`
          : normalizePath(path.relative(path.dirname(filename), font));
        return html.replace('%LATIN_FONT%', href);
      },
    },
  },
  ...applicationPlugins({ ssr: false }),

  legacy({
    targets: ['chrome >= 80'],
    additionalLegacyPolyfills: ['regenerator-runtime/runtime'],
  }),
  precompressAssets(),
];

const hmrHost = process.env.CAST_HMR_HOST;

export default defineConfig(({ mode, command }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const apiProxyTarget = env.VITE_API_PROXY_TARGET || 'https://zoff.me';
  const proxiesRemoteApi = apiProxyTarget.startsWith('https://');

  return {
    plugins,
    css: {
      postcss: {
        plugins: [postcssCascadeLayers()],
      },
    },
    root: '.',
    publicDir: 'public',
    base:
      command === 'build'
        ? assetBase(env.ASSET_ORIGIN, '/casting/receiver/')
        : '/casting/receiver/',
    server: {
      host: true,
      port: 3003,
      strictPort: true,
      proxy: {
        '/api': {
          target: apiProxyTarget,
          changeOrigin: true,
          secure: false,
          configure: (proxy) => {
            if (!proxiesRemoteApi) return;

            proxy.on('proxyReq', (proxyRequest) => {
              proxyRequest.setHeader('origin', apiProxyTarget);
              proxyRequest.setHeader('referer', `${apiProxyTarget}/`);
            });
            proxy.on('proxyRes', (proxyResponse) => {
              const cookies = proxyResponse.headers['set-cookie'];

              if (!cookies) return;

              proxyResponse.headers['set-cookie'] = cookies.map((cookie) =>
                cookie.replace(/; Secure/gi, ''),
              );
            });
          },
        },
      },
      hmr: hmrHost
        ? {
            host: hmrHost,
            protocol: 'wss',
            clientPort: 443,
            path: '/casting/receiver/__hmr',
          }
        : undefined,
    },
    build: {
      outDir: 'dist',
      emptyOutDir: true,
    },
    define: {
      'import.meta.env.VITE_CAST_APP_ID': JSON.stringify(
        process.env.CAST_APP_ID || '1FAF5D9F',
      ),
      'import.meta.env.VITE_CAST_RECEIVER_URL': JSON.stringify(
        process.env.CAST_RECEIVER_URL || '/casting/receiver/',
      ),
      'import.meta.env.VITE_FRONTEND_URL': JSON.stringify(
        process.env.FRONTEND_URL || '',
      ),
      'import.meta.env.VITE_CAST_DEBUG_MODE': JSON.stringify(
        process.env.CAST_DEBUG_MODE || 'false',
      ),
    },
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, './src'),
      },
    },
  };
});
