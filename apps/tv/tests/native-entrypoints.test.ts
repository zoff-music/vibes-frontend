import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'vitest';

test('Android TV and Tizen use their own entrypoints without a route tree', () => {
  assert.equal(existsSync('apps/tv/src/routes'), false);
  assert.match(
    readFileSync('apps/tv/src/index.ts', 'utf8'),
    /registerRootComponent/,
  );
  assert.equal(existsSync('apps/tv/src/tizen/routes'), false);
  assert.match(
    readFileSync('apps/tv/src/tizen/main.tsx', 'utf8'),
    /render\(<TizenApp/,
  );
});

test('TV landing uses ten-foot library grid and preserves focus', () => {
  const source = readFileSync('apps/tv/src/screens/landing-screen.tsx', 'utf8');
  assert.match(source, /hasTVPreferredFocus/);
  assert.match(source, /border-2 bg-tv-card/);
  assert.match(source, /shape="pill"/);
  assert.match(source, /preferred/);
  assert.doesNotMatch(source, /mt-24/);
  assert.equal(source.match(/<NativeField/g)?.length, 2);
  assert.doesNotMatch(source, /inputClassName/);
});
