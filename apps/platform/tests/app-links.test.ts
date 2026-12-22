import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  roomIdFromWebPath,
  webOnlyPathSegments,
  webOnlyRoomPathSegments,
} from '@vibes/shared/web-paths';
import { test } from 'vitest';
import { build } from './build';

interface AppSiteAssociation {
  applinks: { details: { paths: string[] }[] };
}

const association: AppSiteAssociation = JSON.parse(
  readFileSync(
    'apps/platform/public/.well-known/apple-app-site-association',
    'utf8',
  ),
);

/** Only rooms and remote pairing open the iOS app; everything else stays on the web. */
const expectedPaths = [
  'NOT /',
  'NOT /remote',
  '/remote/*',
  '/remotes',
  '/remotes/*',
  ...webOnlyRoomPathSegments.map((segment) => `NOT /rooms/${segment}`),
  '/rooms/?*',
  'NOT /*/*',
  'NOT /*.*',
  ...webOnlyPathSegments.map((segment) => `NOT /${segment}`),
  '/*',
];

test('apple-app-site-association claims only room and remote links', () => {
  assert.deepEqual(association.applinks.details[0]?.paths, expectedPaths);
});

test('every web page is excluded from native room links', () => {
  const pages = build.routes
    .map((route) => route.path)
    .filter((path): path is string => typeof path === 'string')
    .filter(
      (path) =>
        path !== '/' && !path.includes(':') && path !== '*' && path !== '/*',
    );

  for (const path of pages) {
    const sample = path.replace(/\*$/, 'x');
    assert.equal(
      roomIdFromWebPath(sample),
      '',
      `${path} would open as a room in the native apps. Add its first segment to webOnlyPathSegments in packages/shared/src/webPaths.ts.`,
    );
  }
});

test('room links resolve to room ids', () => {
  assert.equal(roomIdFromWebPath('/electro'), 'electro');
  assert.equal(roomIdFromWebPath('/rooms/electro'), 'electro');
  assert.equal(roomIdFromWebPath('/discovery/apps'), '');
  assert.equal(roomIdFromWebPath('/remotes'), '');
  assert.equal(roomIdFromWebPath('/remote'), '');
  assert.equal(roomIdFromWebPath('/remotes/join'), '');
  assert.equal(roomIdFromWebPath('/embed/lounge'), '');
  assert.equal(roomIdFromWebPath('/rooms/create'), '');
  assert.equal(roomIdFromWebPath('/faq'), '');
  assert.equal(roomIdFromWebPath('/favicon.ico'), '');
  assert.equal(roomIdFromWebPath('/'), '');
});
