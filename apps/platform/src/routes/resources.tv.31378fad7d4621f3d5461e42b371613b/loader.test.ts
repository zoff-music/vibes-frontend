import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { TV_PLAYER_PATH } from '@vibes/shared/tv-player';
import { afterEach, test, vi } from 'vitest';

import { build } from '../../../tests/build';

const { default: handle, routes } = build;

const origin = 'https://zoff.me';

test('hosted TV player serves a static official iframe with CSP-hashed inline styles', async () => {
  const response = await handle(
    new Request(`${origin}${TV_PLAYER_PATH}?video=M7lc1UVf-VE&start=42`),
  );
  assert.equal(response.status, 200);
  assert.equal(
    response.headers.get('content-type'),
    'text/html; charset=utf-8',
  );
  assert.equal(
    response.headers.get('referrer-policy'),
    'strict-origin-when-cross-origin',
  );
  assert.equal(response.headers.get('x-robots-tag'), 'noindex, nofollow');
  const csp = response.headers.get('content-security-policy') ?? '';
  assert.doesNotMatch(csp, /frame-ancestors/);
  assert.match(csp, /style-src 'sha256-[A-Za-z0-9+/=]+'/);
  assert.equal(response.headers.get('x-frame-options'), null);
  const html = await response.text();
  assert.match(html, /https:\/\/www.youtube.com\/embed\/M7lc1UVf-VE\?/);
  assert.match(html, /&amp;start=42/);
  assert.match(
    html,
    /allow="autoplay; encrypted-media; fullscreen; picture-in-picture"/,
  );
  assert.match(
    html,
    /<style>[\s\S]*width:\s*100%;[\s\S]*height:\s*100%;[\s\S]*<\/style>/,
  );
  assert.doesNotMatch(html, /<script|127\.0\.0\.1|localhost|rel="stylesheet"/);
});

test('a paused TV session loads its video with autoplay disabled', async () => {
  const response = await handle(
    new Request(`${origin}${TV_PLAYER_PATH}?video=M7lc1UVf-VE&autoplay=0`),
  );
  assert.match(await response.text(), /embed\/M7lc1UVf-VE\?autoplay=0&amp;/);
});

test('the optional TV playback listener has a scoped CSP and uses the official embed', async () => {
  const response = await handle(
    new Request(
      `${origin}${TV_PLAYER_PATH}?activity=1&video=M7lc1UVf-VE&autoplay=0&start=12`,
    ),
  );
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(
    html,
    /embed\/M7lc1UVf-VE\?autoplay=0&amp;.*start=12&amp;enablejsapi=1&amp;origin=https%3A%2F%2Fzoff.me/,
  );
  assert.match(
    html,
    /<script async src="https:\/\/www.youtube.com\/iframe_api">/,
  );
  const script = html.match(/<script>([\s\S]+?)<\/script>/)?.[1];
  assert(script);
  const hash = createHash('sha256').update(script).digest('base64');
  const policy = response.headers.get('content-security-policy') ?? '';
  assert(
    policy.includes(`script-src 'sha256-${hash}' https://www.youtube.com`),
  );
  assert.doesNotMatch(policy, /unsafe-inline|unsafe-eval|frame-ancestors/);
});

test('player route rejects invalid or repeated input without reflecting it into HTML', async () => {
  const queries = [
    '',
    '?video=invalid',
    '?video=%22%3E%3Cscript%3E',
    '?video=M7lc1UVf-VE&video=another',
    '?video=M7lc1UVf-VE&start=-1',
    '?video=M7lc1UVf-VE&start=1.5',
    '?video=M7lc1UVf-VE&start=Infinity',
    '?video=M7lc1UVf-VE&start=86401',
    '?video=M7lc1UVf-VE&start=0&start=10',
  ];
  for (const query of queries) {
    const response = await handle(
      new Request(`${origin}${TV_PLAYER_PATH}${query}`),
    );
    assert.equal(response.status, 400, query);
    assert.equal(await response.text(), 'Invalid video ID or start time.');
  }
});

test('player route defaults to the beginning of the video', async () => {
  const response = await handle(
    new Request(`${origin}${TV_PLAYER_PATH}?video=M7lc1UVf-VE`),
  );
  assert.equal(response.status, 200);
  assert.match(await response.text(), /&amp;start=0/);
});

test('robots excludes the resource prefix without advertising the player URL', async () => {
  const response = await handle(new Request(`${origin}/robots.txt`));
  assert.equal(response.status, 200);
  const body = await response.text();
  assert.match(body, /Disallow: \/resources\//);
  assert(!body.includes(TV_PLAYER_PATH));
  assert(!body.includes('/tv-player'));
});

test('only the unlisted path maps to the player resource', () => {
  const playerRoutes = routes.filter((route) => route.path === TV_PLAYER_PATH);
  assert.equal(playerRoutes.length, 1);
  assert.equal(playerRoutes[0].path, TV_PLAYER_PATH);
  assert(!routes.some((route) => route.path === '/tv-player'));
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});
