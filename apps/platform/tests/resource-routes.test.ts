import assert from 'node:assert/strict';
import { afterEach, test, vi } from 'vitest';
import { faqTopics } from '../src/seo/pages/faq';
import { build } from './build';

const { default: handle, routes } = build;
const origin = 'https://zoff.me';

for (const path of [
  '/robots.txt',
  '/llms.txt',
  '/faq.md',
  '/sitemap.xml',
  '/.well-known/security.txt',
  '/resources/tv/31378fad7d4621f3d5461e42b371613b',
]) {
  test(`production discovery preserves ${path}`, () => {
    const matches = routes.filter((route) => route.path === path);

    assert.equal(matches.length, 1);
    assert.equal(typeof matches[0].loader, 'function');
    assert.equal(matches[0].routePath, undefined);
  });
}

test('llms.txt is a short index of public pages with direct links for both room types', async () => {
  const response = await handle(new Request(`${origin}/llms.txt`));
  assert.equal(response.status, 200);
  assert.equal(
    response.headers.get('content-type'),
    'text/plain; charset=utf-8',
  );
  assert.equal(response.headers.get('cache-control'), 'public, max-age=3600');
  assert.equal(response.headers.get('set-cookie'), null);
  const text = await response.text();
  assert.match(text, /^# Zoff\n\n> .+\n\n/);
  assert.ok(Buffer.byteLength(text) < 2048);

  const sitemap = await handle(new Request(`${origin}/sitemap.xml`));
  const pages = new Set(
    Array.from(
      (await sitemap.text()).matchAll(/<loc>([^<]+)<\/loc>/g),
      (match) => match[1],
    ),
  );
  const music = `${origin}/rooms/create`;
  const watch = `${music}?type=watch`;
  const faq = `${origin}/faq.md`;
  const links = Array.from(
    text.matchAll(/^- \[[^\]]+\]\(([^)]+)\)/gm),
    (match) => match[1],
  );
  assert.equal(new Set(links).size, links.length);
  for (const url of [music, watch, faq]) assert.ok(links.includes(url), url);
  for (const url of links) {
    assert.ok(pages.has(url) || url === faq, url);
  }
});

test('the Markdown FAQ mirrors the public questions, answers and guide links', async () => {
  const response = await handle(new Request(`${origin}/faq.md`));
  assert.equal(response.status, 200);
  assert.equal(
    response.headers.get('content-type'),
    'text/markdown; charset=utf-8',
  );
  assert.equal(response.headers.get('cache-control'), 'public, max-age=3600');
  assert.equal(response.headers.get('set-cookie'), null);
  assert.ok(
    response.headers.get('link')?.includes(`<${origin}/faq>; rel="canonical"`),
  );
  const text = await response.text();
  assert.match(text, /^# Zoff FAQ\n/);
  assert.doesNotMatch(text, /<html|<script/i);
  for (const { title, questions } of faqTopics) {
    assert.ok(text.includes(`## ${title}\n`), title);
    for (const { question, answer, guide } of questions) {
      assert.ok(text.includes(`### ${question}\n\n${answer}`), question);
      if (guide)
        assert.ok(text.includes(`[${guide.label}](${origin}${guide.to})`));
    }
  }
});

test('the server-rendered FAQ advertises its Markdown alternate and the index', async () => {
  const response = await handle(new Request(`${origin}/faq`));
  const html = await response.text();
  assert.match(html, /<link rel="describedby" href="\/llms\.txt"/);
  assert.match(
    html,
    /<link rel="alternate" type="text\/markdown" href="https:\/\/zoff\.me\/faq\.md"/,
  );
});

test('file routes need no explicit IDs and retain room patterns', () => {
  assert.ok(routes.every((route) => route.id === undefined));
  assert.ok(routes.some((route) => route.path === '/:id/*'));
  assert.ok(routes.some((route) => route.path === '/rooms/:id'));
});

test('a room deep link redirects to its room without losing the query', async () => {
  const response = await handle(
    new Request(`${origin}/rooms/electro?type=watch`),
  );
  assert.equal(response.status, 302);
  assert.equal(response.headers.get('location'), '/electro?type=watch');
});

test('shared resources are inferred without UI or aliases', () => {
  for (const [path, handler] of [
    ['/resources/profiles', 'clientLoader'],
    ['/resources/profiles', 'clientAction'],
    ['/resources/roots', 'loader'],
    ['/resources/recents', 'clientLoader'],
    ['/resources/remotes', 'clientAction'],
  ] as const) {
    const matches = routes.filter((route) => route.path === path);

    assert.equal(matches.length, 1);
    assert.equal(typeof matches[0][handler], 'function');
    assert.equal(matches[0].routePath, undefined);
    assert.equal(matches[0].id, undefined);
    assert.equal(matches[0].Component, undefined);
    assert.equal(matches[0].component, undefined);
  }

  assert.ok(!routes.some((route) => route.path === '/remote-control'));
  assert.ok(!routes.some((route) => route.path === '/resources/room-reminder'));
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});
