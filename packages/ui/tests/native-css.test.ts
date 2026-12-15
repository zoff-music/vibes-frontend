import { createRequire } from 'node:module';
import { expect, test } from 'vitest';

// Use Metro's CommonJS entry without importing React Native globals into DOM tests.
const { compile }: { compile(css: string): { stylesheet(): unknown } } =
  createRequire(import.meta.url)('react-native-css/compiler');

test('native styles compile Tailwind utilities with CSS variables', () => {
  const sheet = compile(
    '.bg-primary { background-color: var(--color-primary); }',
  ).stylesheet();

  expect(sheet).toMatchObject({ s: [['bg-primary', expect.anything()]] });
});
