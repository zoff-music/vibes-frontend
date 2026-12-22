import assert from 'node:assert/strict';
import { afterEach, test, vi } from 'vitest';
import { shouldTransitionPage } from './viewTransitionPolicy.ts';

function page(pathname: string, path = pathname) {
  return { url: `https://zoff.me${pathname}`, path, params: {} };
}

test('page changes animate but URL-only changes remain still', () => {
  assert.equal(shouldTransitionPage(page('/'), page('/discovery/apps')), true);
  assert.equal(
    shouldTransitionPage(page('/privacy-policy'), page('/security')),
    true,
  );
  assert.equal(
    shouldTransitionPage(
      page('/rooms/explore'),
      page('/rooms/explore?type=watch'),
    ),
    false,
  );
  assert.equal(shouldTransitionPage(page('/'), page('/#explore-zoff')), false);
  assert.equal(
    shouldTransitionPage(page('/discovery/apps'), page('/discovery/apps')),
    false,
  );
});

test('home scenes and device settings retain their own animations', () => {
  assert.equal(
    shouldTransitionPage(page('/'), page('/?type=watch&mode=ai')),
    false,
  );
  assert.equal(
    shouldTransitionPage(page('/'), page('/settings/device')),
    false,
  );
  assert.equal(
    shouldTransitionPage(page('/settings/device'), page('/')),
    false,
  );
  assert.equal(
    shouldTransitionPage(page('/discovery/apps'), page('/settings/device')),
    true,
  );
});

test('opening Remote settings keeps the same pairing or controller page', () => {
  for (const base of ['/remotes/join', '/remotes/screen']) {
    const settings = page(`${base}/settings/device?source=phone`);
    assert.equal(shouldTransitionPage(page(base), settings), false);
    assert.equal(shouldTransitionPage(settings, page(base)), false);
    assert.equal(shouldTransitionPage(settings, page('/rooms/explore')), true);
    assert.equal(shouldTransitionPage(settings, page('/remotes/other')), true);
  }
});

test('room entry and exit animate while same-room panels stay live', () => {
  assert.equal(
    shouldTransitionPage(
      page('/electro', '/:id/*'),
      page('/electro/chat', '/:id/*'),
    ),
    false,
  );
  assert.equal(
    shouldTransitionPage(page('/electro', '/:id/*'), page('/')),
    true,
  );
  assert.equal(
    shouldTransitionPage(page('/'), page('/electro', '/:id/*')),
    true,
  );
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});
