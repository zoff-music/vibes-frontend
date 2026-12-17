import { readFile } from 'node:fs/promises';
import { expect, it } from 'vitest';
import { nativeConstants } from './nativeTheme';

it('translates light and dark CSS tokens independently of system theme', () => {
  const source = nativeConstants(`
    :root { --theme-bg: #0102ff; }
    @media (prefers-color-scheme: dark) { :root:not(.theme-light) { --theme-bg: #111111; } }
    .dark { --theme-bg: #AB1000; }
  `);
  expect(source).toContain(
    'LIGHT: tauri::window::Color = tauri::window::Color(1, 2, 255, 255)',
  );
  expect(source).toContain(
    'DARK: tauri::window::Color = tauri::window::Color(171, 16, 0, 255)',
  );
  expect(() => nativeConstants('.dark { --theme-bg: #123456; }')).toThrow(
    ':root',
  );
});

it('can generate native colors from the shared theme', async () => {
  const css = await readFile(
    new URL(import.meta.resolve('@vibes/tailwind/base.css')),
    'utf8',
  );
  const native = nativeConstants(css);
  expect(native).toContain('pub const DARK:');
  expect(native).toContain('pub const LIGHT:');
});
