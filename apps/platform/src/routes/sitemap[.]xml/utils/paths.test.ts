import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { test } from 'vitest';
import { sitemapPaths } from './paths.ts';

const routes = new URL('../../', import.meta.url);

function routeDirectory(url: string) {
  const [path] = url.split('?');
  return path === '/' ? '_index' : path.slice(1).replaceAll('/', '.');
}

test('every sitemap path is a real page route', () => {
  for (const path of sitemapPaths) {
    const directory = new URL(`${routeDirectory(path)}/`, routes);
    assert.ok(existsSync(directory), `${path} has no route`);
    assert.ok(
      readdirSync(directory).some((file) => /^meta\.tsx?$/.test(file)),
      `${path} has no page metadata`,
    );
  }
});

test('only the Watch setup has a dedicated query URL', () => {
  assert.deepEqual(
    sitemapPaths.filter((path) => path.includes('?')),
    ['/rooms/create?type=watch'],
  );
});

test('the sitemap lists each page once and every discovery guide', () => {
  assert.equal(new Set(sitemapPaths).size, sitemapPaths.length);

  const guides = readdirSync(routes)
    .filter((name) => name.startsWith('discovery.'))
    .map((name) => `/${name.replace('.', '/')}`);
  for (const guide of guides) assert.ok(sitemapPaths.includes(guide), guide);
});

test('retired feature pages stay out of the sitemap', () => {
  assert.ok(sitemapPaths.every((path) => !path.startsWith('/features')));
});
