import { afterEach, expect, it, vi } from 'vitest';
import '../index.css';
import { viewTransition } from './viewTransition';

const surface = document.createElement('div');
surface.id = 'page-content';

function route(pathname: string, path = pathname) {
  return {
    url: new URL(pathname, location.origin).href,
    path,
    params: {},
    state: 'idle' as const,
    loaded: true,
  };
}

afterEach(() => {
  vi.restoreAllMocks();
  surface.replaceChildren();
  surface.remove();
});

it('commits fast consecutive routes immediately and animates only the incoming main', () => {
  document.body.append(surface);
  const capture = vi.spyOn(document, 'startViewTransition');
  const boundary = document.createElement('template');
  surface.append(boundary);
  for (const path of ['/rooms/explore', '/discovery/apps', '/faq']) {
    const page = document.createElement('main');
    viewTransition(
      () => surface.replaceChildren(boundary, page),
      route('/'),
      route(path),
    );

    expect(page.isConnected).toBe(true);
    expect(getComputedStyle(page).animationName).toBe('route-enter');
    expect(getComputedStyle(surface).animationName).toBe('none');
    expect(boundary.hasAttribute('data-route-enter')).toBe(false);
  }
  expect(capture).not.toHaveBeenCalled();
});

it('keeps the room toolbar still and skips snapshots when no player is docking', () => {
  const header = document.createElement('header');
  const content = document.createElement('section');
  content.dataset.roomContent = '';
  document.body.append(surface);
  viewTransition(
    () => surface.append(header, content),
    route('/'),
    route('/test-room', '/:id/*'),
  );
  expect(getComputedStyle(content).animationName).toBe('route-enter');
  expect(getComputedStyle(header).animationName).toBe('none');
});

it('skips animation for initial hydration, reduced motion, hash jumps and filters', () => {
  const page = document.createElement('main');
  document.body.append(surface);
  surface.append(page);
  const commit = vi.fn();
  viewTransition(commit, { ...route('/'), loaded: false }, route('/faq'));
  viewTransition(commit, route('/faq'), route('/faq#help'));
  viewTransition(
    commit,
    route('/rooms/explore'),
    route('/rooms/explore?type=watch'),
  );
  const reduced = window.matchMedia('all');
  vi.spyOn(window, 'matchMedia').mockReturnValue(reduced);
  viewTransition(commit, route('/'), route('/faq'));
  expect(commit).toHaveBeenCalledTimes(4);
  expect(page.hasAttribute('data-route-enter')).toBe(false);
});
