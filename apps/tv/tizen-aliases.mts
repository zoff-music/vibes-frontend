import { fileURLToPath } from 'node:url';

// Keep the Expo transport and AppState out of the Samsung package and its tests.
export const tizenAliases = [
  {
    find: /^@\/lib\/(api|app-visibility)$/,
    replacement: fileURLToPath(new URL('./src/tizen/$1.ts', import.meta.url)),
  },
  {
    find: /^@\//,
    replacement: fileURLToPath(new URL('./src/', import.meta.url)),
  },
];
