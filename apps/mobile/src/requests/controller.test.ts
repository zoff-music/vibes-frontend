import { api as client } from '@vibes/api';
import { beforeEach, expect, it, vi } from 'vitest';
import { changeControllerRoom, resetControllerPosition } from './controller';
import { pairController } from './pair-controller';
import { skipItem, updatePlayback, updateQueue } from './playback';

const requests = vi.hoisted(() => ({
  pairRemote: vi.fn(),
  resolveRoom: vi.fn(),
  updateRemote: vi.fn(),
  fetchPlayback: vi.fn(),
  skip: vi.fn(),
  vote: vi.fn(),
  removePlaylistItem: vi.fn(),
  updatePlayback: vi.fn(),
  createPlayback: vi.fn(),
  createQueue: vi.fn(),
}));
vi.mock('@/lib/api', () => ({
  mobileApi: { kind: 'phone' },
  getRemoteRequestErrorMessage: () => 'Pair again.',
  getRequestErrorMessage: (_: Error, message: string) => message,
}));
vi.mock('@vibes/api', () => ({
  api: { kind: 'controller' },
  createRoomReadRequests: () => requests,
  createRoomPlaybackRequests: (target: unknown) => {
    requests.createPlayback(target);
    return requests;
  },
  createRoomQueueRequests: (target: unknown) => {
    requests.createQueue(target);
    return requests;
  },
  createRemoteRequests: () => requests,
}));
const controller = { client, remoteId: 'display' };
const player = { controller: client, id: 'studio' };
beforeEach(() => {
  vi.resetAllMocks();
  requests.resolveRoom.mockResolvedValue([null, { id: 'next' }]);
  requests.fetchPlayback.mockResolvedValue([
    null,
    {
      isPlaying: false,
      positionMs: 3500,
      currentPlaylistItem: { id: 'song', duration: 3 },
    },
  ]);
  requests.updateRemote.mockResolvedValue([null, {}]);
});

it('cancels either stage of a room change or position reset when the player changes', async () => {
  for (const operation of [changeControllerRoom, resetControllerPosition]) {
    const request = new AbortController();
    const pending = operation(controller, 'studio', request.signal);
    request.abort();
    await pending;
  }
  expect(requests.resolveRoom).toHaveBeenCalledWith('studio', {
    signal: expect.any(AbortSignal),
  });
  expect(requests.fetchPlayback).toHaveBeenCalledWith('studio', {
    signal: expect.any(AbortSignal),
  });
  expect(requests.updateRemote).not.toHaveBeenCalled();
});

it('passes the same signal and the resolved room or bounded position to the paired player', async () => {
  const signal = new AbortController().signal;
  await changeControllerRoom(controller, 'studio', signal);
  await resetControllerPosition(controller, 'studio', signal);
  expect(requests.updateRemote.mock.calls).toEqual([
    ['display', { roomId: 'next' }, { signal }],
    [
      'display',
      {
        currentPlaylistItemId: 'song',
        playbackIsPlaying: false,
        playbackPositionMs: 3000,
      },
      { signal },
    ],
  ]);
});

it('uses the paired client for host controls, queue changes and errors', async () => {
  const signal = new AbortController().signal;
  requests.updatePlayback.mockResolvedValueOnce([null, { positionMs: 50 }]);
  requests.skip.mockResolvedValueOnce([null, { voted: true }]);
  requests.vote.mockResolvedValueOnce([null, {}]);
  requests.removePlaylistItem.mockResolvedValueOnce([
    new Error('expired'),
    null,
  ]);
  expect((await updatePlayback(player, 'seek', 50, signal)).data).toEqual({
    positionMs: 50,
  });
  expect(requests.updatePlayback).toHaveBeenCalledExactlyOnceWith(
    player.id,
    'seek',
    50,
    { signal },
  );
  expect((await skipItem(player, signal)).data).toEqual({ voted: true });
  expect(requests.createPlayback).toHaveBeenLastCalledWith(client);
  expect((await updateQueue(player, 'vote', 'track', signal)).error).toBe('');
  expect(requests.vote).toHaveBeenCalledExactlyOnceWith(player.id, 'track', {
    signal,
  });
  expect((await updateQueue(player, 'remove', 'track', signal)).error).toBe(
    'Pair again.',
  );
  expect(requests.createQueue).toHaveBeenLastCalledWith(client);
  expect(requests.removePlaylistItem).toHaveBeenCalledExactlyOnceWith(
    player.id,
    'track',
    { signal },
  );
});

it('accepts credentials only for the requested player and a nonempty token', async () => {
  const signal = new AbortController().signal;
  const input = { pairingCode: '123456' };
  const session = { id: 'display', controllerToken: 'token' };
  requests.pairRemote
    .mockResolvedValueOnce([null, { ...session, controllerToken: ' ' }])
    .mockResolvedValueOnce([null, { ...session, id: 'other' }])
    .mockResolvedValueOnce([null, session]);
  expect((await pairController('display', input, signal)).data).toBeNull();
  expect((await pairController('display', input, signal)).data).toBeNull();
  expect((await pairController('display', input, signal)).data).toEqual(
    session,
  );
  expect(requests.pairRemote).toHaveBeenLastCalledWith('display', input, {
    signal,
  });
});
