import { routePreloads } from '@kasperrt/smolter/utils/assets';
import { expect, test } from 'vitest';
import { createRoutePreloads } from './preloads.ts';

const assets = [
  { path: '/', files: ['home.js'] },
  { path: '/rooms/new', files: ['create.js'] },
  { path: '/rooms/:id', files: ['room.js', 'player.js'], styles: ['room.css'] },
  { path: '/rooms/archive', files: ['archive.js'] },
  { path: '/embed/*', files: ['embed.js'] },
];

test.each(['/', 'https://cdn.example.com/admin/'])(
  'preserves Smolter preload order and first-match behavior at %s',
  (base) => {
    const links = createRoutePreloads(assets, base);
    for (const path of [
      '/',
      '/rooms/new/',
      '/rooms/live',
      '/rooms/archive',
      '/embed/room/queue',
      '/missing',
    ]) {
      expect(links(path).join(', ')).toBe(routePreloads(assets, path, base));
    }
    expect(links('/rooms/first')).toBe(links('/rooms/second'));
    expect(links('/embed/one')).toBe(links('/embed/two'));
  },
);

test('rejects unsafe asset URLs when preparing the build', () => {
  expect(() =>
    createRoutePreloads([{ path: '/:id', files: ['bad>file.js'] }], '/'),
  ).toThrow('Unsafe preload asset URL');
});
