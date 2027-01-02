import { api as controller } from '@vibes/api';
import { beforeEach, expect, it, vi } from 'vitest';
import { storeRemoteSession } from '@/lib/remote-storage';
import {
  getRoomAdminPasswordStorageKey,
  remoteStorageKey,
  remoteTokenStorageKey,
} from '@/lib/storage-keys';
import { loadControllerTarget } from './load-controller-target';
import { openRoom } from './open-room';
import { authenticateRoomAdmin, logOutRoomAdmin } from './room-settings';

const mocks = vi.hoisted(() => ({
  getSecureValue: vi.fn(),
  deleteSecureValue: vi.fn(),
  setSecureValue: vi.fn(),
  resolveRoom: vi.fn(),
  fetchRoom: vi.fn(),
  fetchPlaylistItems: vi.fn(),
  joinRoom: vi.fn(),
  logOutRoomAdmin: vi.fn(),
  getItems: vi.fn(),
  lifecycle: vi.fn(),
}));
vi.mock('@/lib/secure-storage', () => mocks);
vi.mock('@/lib/api', () => ({
  mobileApi: {},
  getRequestErrorMessage: (_: Error, fallback: string) => fallback,
  getRemoteRequestErrorMessage: (_: Error, fallback: string) => fallback,
}));
vi.mock('@vibes/api', () => ({
  api: { v3: { get: mocks.getItems } },
  getHttpError: (error: { status: number }) => ({ response: error }),
  createRoomReadRequests: () => mocks,
  createRoomPlaybackRequests: () => ({ fetchPlayback: async () => [null, {}] }),
  createRoomLifecycleRequests: (client: unknown) => {
    mocks.lifecycle(client);
    return mocks;
  },
}));

const id = 'electro';
const adminKey = getRoomAdminPasswordStorageKey(id);
const room = {
  id,
  hasPassword: true,
  settings: { enabledSources: ['youtube'] },
};
const signal = new AbortController().signal;

beforeEach(() => {
  vi.resetAllMocks();
  mocks.fetchRoom.mockResolvedValue([null, room]);
  mocks.resolveRoom.mockResolvedValue([null, room]);
  mocks.fetchPlaylistItems.mockResolvedValue([null, []]);
  mocks.getSecureValue.mockResolvedValue([null, 'saved']);
  mocks.deleteSecureValue.mockResolvedValue([null]);
  mocks.setSecureValue.mockResolvedValue([null]);
  mocks.joinRoom.mockResolvedValue([null, { room, isAdmin: true }]);
  mocks.logOutRoomAdmin.mockResolvedValue([null]);
  mocks.getItems.mockResolvedValue([null, { total: 86, data: [{}] }]);
});

it('distinguishes obsolete credentials from transient failures and reuses the resolved room', async () => {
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
    vi.clearAllMocks();
    mocks.resolveRoom.mockResolvedValue([
      null,
      { ...room, hasPassword: scenario.hasPassword },
    ]);
    mocks.getSecureValue.mockResolvedValue([null, scenario.password]);
    if (scenario.status)
      mocks.joinRoom.mockResolvedValue([{ status: scenario.status }, null]);
    else mocks.joinRoom.mockResolvedValue([null, { room, isAdmin: true }]);

    const result = await openRoom(id, '', signal);
    expect(result.status).toBe('joined');
    if (result.status !== 'joined') return;
    expect(mocks.joinRoom).toHaveBeenCalledTimes(scenario.joins);
    expect(mocks.deleteSecureValue).toHaveBeenCalledTimes(
      Number(scenario.removed),
    );
    if (scenario.removed)
      expect(mocks.deleteSecureValue).toHaveBeenCalledWith(adminKey);
    expect(Boolean(result.warning)).toBe(scenario.warning);
    if (scenario.status >= 429)
      expect(result.warning).not.toMatch(/not accepted|rejected/);
    expect(mocks.setSecureValue).not.toHaveBeenCalled();
    expect(mocks.fetchRoom).not.toHaveBeenCalled();
  }
});

it('keeps saved credentials when an explicitly entered password is rejected', async () => {
  mocks.joinRoom.mockResolvedValue([{ status: 403 }, null]);
  expect(await openRoom(id, 'wrong', signal)).toMatchObject({
    status: 'error',
    message: expect.stringMatching(/authenticate/),
  });
  expect(mocks.deleteSecureValue).not.toHaveBeenCalled();
  expect(mocks.getSecureValue).not.toHaveBeenCalled();
});

it('opens with the authenticated room and saves a newly entered password once', async () => {
  expect(await openRoom(id, 'correct', signal)).toMatchObject({
    status: 'joined',
    snapshot: { room: { id, isAdmin: true } },
  });
  expect(mocks.setSecureValue).toHaveBeenCalledExactlyOnceWith(
    adminKey,
    'correct',
  );
  expect(mocks.fetchRoom).not.toHaveBeenCalled();
});

it('keeps remote admin changes out of local room credentials', async () => {
  const target = { id, controller };
  await authenticateRoomAdmin(target, 'correct', signal);
  await logOutRoomAdmin(target, signal);
  expect(mocks.lifecycle).toHaveBeenCalledWith(controller);
  expect(mocks.setSecureValue).not.toHaveBeenCalled();
  expect(mocks.deleteSecureValue).not.toHaveBeenCalled();
  await authenticateRoomAdmin({ id }, 'correct', signal);
  await logOutRoomAdmin({ id }, signal);
  expect(mocks.setSecureValue).toHaveBeenCalledExactlyOnceWith(
    adminKey,
    'correct',
  );
  expect(mocks.deleteSecureValue).toHaveBeenCalledExactlyOnceWith(adminKey);
});

it('requires complete credentials before saving a remote session', async () => {
  for (const input of [
    { id: ' ', controllerToken: 'pair' },
    { id: 'screen', controllerToken: '' },
  ])
    expect(await storeRemoteSession(input)).toBeTruthy();
  expect(mocks.setSecureValue).not.toHaveBeenCalled();
  expect(
    await storeRemoteSession({ id: 'screen', controllerToken: 'pair' }),
  ).toBe('');
  expect(mocks.setSecureValue.mock.calls).toEqual([
    [remoteStorageKey, 'screen'],
    [remoteTokenStorageKey, 'pair'],
  ]);
  expect(await storeRemoteSession(null)).toBe('');
  expect(mocks.deleteSecureValue.mock.calls).toEqual([
    [remoteStorageKey],
    [remoteTokenStorageKey],
  ]);
});

it('offers creation only when the room name is missing', async () => {
  mocks.resolveRoom.mockResolvedValueOnce([{ status: 404 }, null]);
  expect(await openRoom(id, '', signal)).toEqual({ status: 'notFound' });
  mocks.fetchPlaylistItems.mockResolvedValueOnce([{ status: 404 }, null]);
  expect(await openRoom(id, '', signal)).toMatchObject({
    status: 'error',
    message: expect.stringMatching(/Could not open/),
  });
  expect(mocks.deleteSecureValue).not.toHaveBeenCalled();
});

it('discards a cancelled room read and leaves stored credentials intact', async () => {
  const request = new AbortController();
  mocks.fetchPlaylistItems.mockImplementationOnce(async () => {
    request.abort();
    return [null, []];
  });
  expect(await openRoom(id, '', request.signal)).toMatchObject({
    status: 'error',
    message: expect.stringMatching(/cancelled/),
  });
  expect(mocks.deleteSecureValue).not.toHaveBeenCalled();
  expect(mocks.setSecureValue).not.toHaveBeenCalled();
});

it('reads one queue row for the full count and rejects obsolete remote targets', async () => {
  const request = new AbortController();
  const args = { client: controller, roomId: id, signal: request.signal };
  expect(await loadControllerTarget(args)).toMatchObject({
    playlistItemCount: 86,
  });
  expect(mocks.getItems).toHaveBeenCalledWith(
    '/rooms/{id}/items',
    { id, $search: { from: 1, to: 1 } },
    { signal: request.signal },
  );
  expect(await loadControllerTarget({ ...args, roomId: 'other' })).toBeNull();
  request.abort();
  expect(await loadControllerTarget(args)).toBeNull();
  expect(mocks.getItems).toHaveBeenCalledTimes(2);
});

it('never saves credentials for a response without matching admin access', async () => {
  for (const session of [
    { room, isAdmin: false },
    { room: { ...room, id: 'different' }, isAdmin: true },
  ]) {
    mocks.joinRoom.mockResolvedValue([null, session]);
    expect(await openRoom(id, 'password', signal)).toMatchObject({
      status: 'error',
    });
    expect(
      await authenticateRoomAdmin({ id }, 'password', signal),
    ).toMatchObject({ data: null });
  }
  expect(mocks.setSecureValue).not.toHaveBeenCalled();
  expect(mocks.deleteSecureValue).not.toHaveBeenCalled();
  expect(mocks.fetchPlaylistItems).not.toHaveBeenCalled();
});
