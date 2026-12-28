import assert from 'node:assert/strict';
import {
  getThemeClass,
  getThemeFromCookies,
  readThemeCookie,
} from '@vibes/shared/theme-cookie';
import { test } from 'vitest';

function preferencesCookie(value: unknown): string {
  return `preferences=${Buffer.from(JSON.stringify(value)).toString('base64url')}`;
}

test('reads the shared theme preference and maps document classes', () => {
  for (const theme of ['dark', 'light', 'auto'] as const) {
    const cookie = preferencesCookie({ theme });
    const expectedClass = { dark: 'dark', light: 'theme-light', auto: '' };

    assert.equal(getThemeFromCookies(cookie), theme);
    assert.equal(getThemeClass(cookie), expectedClass[theme]);
  }
});

test('supports quoted, percent-encoded and standard base64 preferences', () => {
  const encoded = Buffer.from(
    JSON.stringify({ theme: 'dark', name: 'ø' }),
  ).toString('base64');
  const cookie = `unrelated=%broken; preferences=${encodeURIComponent(`"${encoded}"`)}`;

  assert.equal(getThemeFromCookies(cookie), 'dark');
});

test('missing or malformed preferences fall back to automatic theme', () => {
  const cookies = [
    null,
    '',
    'other=dark',
    'preferences=%broken',
    'preferences=invalid',
    preferencesCookie(null),
    preferencesCookie('dark'),
    preferencesCookie({ theme: 'unknown' }),
    preferencesCookie({ theme: 1 }),
    preferencesCookie({}),
  ];

  for (const cookie of cookies) {
    assert.equal(getThemeFromCookies(cookie), 'auto');
    assert.equal(getThemeClass(cookie), '');
  }
});

test('the store can reject incompatible versions without forcing a theme', () => {
  const legacy = preferencesCookie({ theme: 'light' });
  assert.equal(getThemeFromCookies(legacy), 'light');
  assert.equal(readThemeCookie(legacy, 1), null);
  assert.equal(
    readThemeCookie(preferencesCookie({ version: 2, theme: 'dark' }), 1),
    null,
  );
  assert.equal(
    readThemeCookie(preferencesCookie({ version: 1, theme: 'auto' }), 1),
    'auto',
  );
  assert.equal(
    readThemeCookie(preferencesCookie({ version: 1, theme: 'light' }), 1),
    'light',
  );
});
