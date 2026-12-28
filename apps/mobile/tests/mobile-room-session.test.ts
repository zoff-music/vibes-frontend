import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { build } from 'esbuild';
import { afterEach, test, vi } from 'vitest';

const result = await build({
  stdin: {
    contents: `export { updateRoomSession } from './apps/mobile/src/requests/update-room-session';
      export { updateRemoteSession } from './apps/mobile/src/requests/update-remote-session';
      export { loadControllerTarget } from './apps/mobile/src/requests/load-controller-target';
      export { state } from 'fixture';`,
    resolveDir: process.cwd(),
  },
  alias: {
    '@/lib/storage-keys': resolve('apps/mobile/src/lib/storage-keys.ts'),
    '@/lib/mobile-content': resolve('apps/mobile/src/lib/mobile-content.ts'),
  },
  bundle: true,
  format: 'esm',
  platform: 'node',
  write: false,
  plugins: [
    {
      name: 'room-session-fixture',
      setup(builder) {
        builder.onResolve(
          { filter: /^(fixture|@vibes\/api|@\/lib\/(api|secure-storage))$/ },
          () => ({ path: 'fixture', namespace: 'fixture' }),
        );
        builder.onLoad({ filter: /.*/, namespace: 'fixture' }, () => ({
          contents: `
        export const state = { hasPassword: false, password: 'old-password', status: 0, joins: 0, deleted: [], saved: [] };
        const room = () => ({ id: 'electro', hasPassword: state.hasPassword, isAdmin: false, settings: {enabledSources:['youtube']} });
        export const createRemoteApi = (id, token) => ({
          v3: {
            get: async (path, params, options) => {
              state.page = { id, token, path, params, signal: options.signal };
              return [null, { total: 86, data: [{}] }];
            },
          },
        });
        export const mobileApi = {};
        export const getHttpError = error => ({ response: { status: error.status } });
        export const getRequestErrorMessage = async (_error, fallback) => fallback;
        export const createRoomReadRequests = () => ({
          fetchRoom: async () => [null, room()],
          resolveRoom: async () => state.missingRoom ? [{ status: 404 }, null] : [null, room()],
          fetchPlaylistItems: async () => {
            state.onRead?.();
            return state.missingItems ? [{ status: 404 }, null] : [null, []];
          },
        });
        export const createRoomPlaybackRequests = () => ({ fetchPlayback: async () => [null, {}] });
        export const createRoomLifecycleRequests = () => ({
          joinRoom: async () => {
            state.joins++;
            return state.status ? [{ status: state.status }, null] : [null, { room: room() }];
          },
        });
        export const getSecureValue = async () => [null, state.password];
        export const deleteSecureValue = async key => { state.deleted.push(key); return [null]; };
        export const setSecureValue = async (key, value) => { state.saved.push([key, value]); return [null]; };
      `,
        }));
      },
    },
  ],
});
const source = Buffer.from(result.outputFiles[0].contents).toString('base64');
const { updateRoomSession, updateRemoteSession, loadControllerTarget, state } =
  await import(`data:text/javascript;base64,${source}`);
const adminKey = 'zoff.mobile.room-admin.65-6c-65-63-74-72-6f';

test('room opening distinguishes obsolete credentials from transient failures', async () => {
  for (const scenario of [
    {
      hasPassword: false,
      password: 'old-password',
      status: 403,
      joins: 0,
      removed: true,
      warning: false,
    },
    {
      hasPassword: false,
      password: '',
      status: 0,
      joins: 0,
      removed: false,
      warning: false,
    },
    {
      hasPassword: true,
      password: '',
      status: 0,
      joins: 0,
      removed: false,
      warning: false,
    },
    {
      hasPassword: true,
      password: 'valid',
      status: 0,
      joins: 1,
      removed: false,
      warning: false,
    },
    {
      hasPassword: true,
      password: 'invalid',
      status: 403,
      joins: 1,
      removed: true,
      warning: true,
    },
    {
      hasPassword: true,
      password: 'saved',
      status: 503,
      joins: 1,
      removed: false,
      warning: true,
    },
    {
      hasPassword: true,
      password: 'saved',
      status: 429,
      joins: 1,
      removed: false,
      warning: true,
    },
  ]) {
    Object.assign(state, { ...scenario, joins: 0, deleted: [], saved: [] });
    const result = await updateRoomSession({
      input: { intent: 'open' },
      params: { id: 'electro' },
      signal: new AbortController().signal,
    });

    assert.equal(result.data.intent, 'joined');
    assert.equal(result.error, '');
    assert.equal(state.joins, scenario.joins);
    assert.equal(state.deleted.includes(adminKey), scenario.removed);
    assert.equal(Boolean(result.data.warning), scenario.warning);

    if (scenario.status >= 429 && scenario.hasPassword) {
      assert.doesNotMatch(result.data.warning, /not accepted|rejected/);
    }
  }
});

test('explicit rejected admin authentication still fails without deleting saved credentials', async () => {
  Object.assign(state, {
    hasPassword: true,
    password: 'saved',
    status: 403,
    joins: 0,
    deleted: [],
    saved: [],
  });
  const result = await updateRoomSession({
    input: { intent: 'open', password: 'wrong' },
    params: { id: 'electro' },
    signal: new AbortController().signal,
  });

  assert.equal(result.data, null);
  assert.match(result.error, /authenticate/);
  assert.equal(state.deleted.includes(adminKey), false);
});

test('remote sessions require both credentials before writing to secure storage', async () => {
  const args = { params: {}, signal: new AbortController().signal };
  Object.assign(state, { saved: [], deleted: [] });

  for (const input of [
    { intent: 'save' },
    { intent: 'save', remoteId: 'screen', controllerToken: null },
    { intent: 'save', remoteId: ' ', controllerToken: 'pair' },
    { intent: 'save', remoteId: 'screen', controllerToken: '' },
  ]) {
    const result = await updateRemoteSession({ ...args, input });
    assert.equal(result.data, null);
    assert.ok(result.error);
  }
  assert.deepEqual(state.saved, []);

  const input = { intent: 'save', remoteId: 'screen', controllerToken: 'pair' };
  const saved = await updateRemoteSession({ ...args, input });
  assert.equal(saved.data, true);
  assert.deepEqual(state.saved, [
    ['zoff.mobile.remote', 'screen'],
    ['zoff.mobile.remote-token', 'pair'],
  ]);

  const cleared = await updateRemoteSession({
    ...args,
    input: { intent: 'clear' },
  });
  assert.equal(cleared.data, true);
  assert.deepEqual(state.deleted, [
    'zoff.mobile.remote',
    'zoff.mobile.remote-token',
  ]);
});

test('only a missing room name offers creation after opening a mobile room', async () => {
  Object.assign(state, {
    hasPassword: false,
    password: '',
    missingRoom: true,
    deleted: [],
    saved: [],
  });
  const args = {
    input: { intent: 'open' },
    params: { id: 'electro' },
    signal: new AbortController().signal,
  };
  const missing = await updateRoomSession(args);
  assert.equal(missing.error, 'ROOM_NOT_FOUND');
  Object.assign(state, { missingRoom: false, missingItems: true });
  const incomplete = await updateRoomSession(args);
  assert.match(incomplete.error, /Could not open/);
  assert.equal(incomplete.data, null);
  assert.deepEqual(state.deleted, []);
});

test('a cancelled room read leaves the paired remote in secure storage', async () => {
  const request = new AbortController();
  Object.assign(state, {
    hasPassword: false,
    password: '',
    deleted: [],
    saved: [],
    onRead: () => request.abort(),
  });
  const result = await updateRoomSession({
    input: { intent: 'open' },
    params: { id: 'electro' },
    signal: request.signal,
  });
  assert.equal(request.signal.aborted, true);
  assert.equal(result.data, null);
  assert.match(result.error, /cancelled/);
  assert.deepEqual(state.deleted, []);
  assert.deepEqual(state.saved, []);
});

test('remote Add reads one queue row for the full count and rejects obsolete targets', async () => {
  const request = new AbortController();
  const args = {
    controllerToken: 'pair',
    remoteId: 'screen',
    roomId: 'electro',
    signal: request.signal,
  };
  const result = await loadControllerTarget(args);
  assert.equal(result.playlistItemCount, 86);
  assert.deepEqual(state.page, {
    id: 'screen',
    token: 'pair',
    path: '/rooms/{id}/items',
    params: { id: 'electro', $search: { from: 1, to: 1 } },
    signal: request.signal,
  });
  assert.equal(await loadControllerTarget({ ...args, roomId: 'other' }), null);
  state.page = null;
  request.abort();
  assert.equal(await loadControllerTarget(args), null);
  assert.equal(state.page, null);
});

afterEach(() => {
  Object.assign(state, {
    missingRoom: false,
    missingItems: false,
    onRead: null,
    page: null,
  });
  vi.restoreAllMocks();
  vi.useRealTimers();
});
