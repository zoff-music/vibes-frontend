import type { RoomSSEV3Callback } from '@vibes/api';
import type { PlaybackStateV2, RoomV2 } from '@vibes/models';
import {
  DEFAULT_ROOM_SETTINGS,
  usePlaybackStore,
  useRoomStore,
} from '@vibes/shared';
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { TizenApp } from './tizen-app';

const transport = vi.hoisted(() => ({
  providers: vi.fn(),
  rooms: vi.fn(),
  read: vi.fn(),
  playlist: vi.fn(),
  reserve: vi.fn(),
  create: vi.fn(),
  track: vi.fn(),
  subscribe: vi.fn(),
  stop: vi.fn(),
}));

vi.mock('@/lib/api', () => ({
  tvPlatform: 'tizen',
  tvAnalytics: { trackPageview: transport.track, trackPlayback: vi.fn() },
  tvApi: {
    get: transport.providers,
    post: transport.reserve,
    v2: { get: transport.read, post: transport.create },
    v3: { get: transport.playlist },
  },
  tvApiV3: { get: transport.rooms, sse: transport.subscribe },
}));

const room: RoomV2 = {
  id: 'café & jazz',
  name: 'Café & Jazz',
  roomType: 'WATCH',
  mode: 'server',
  createdAt: '2026-01-01',
  isGenerating: false,
  generationCount: 0,
  roomGenerationMaxDailyCount: 2,
  roomGenerationMaxExistingPlaylistItems: 59,
  hasPassword: false,
  settings: { ...DEFAULT_ROOM_SETTINGS, enabledSources: ['youtube'] },
};
const playback: PlaybackStateV2 = {
  currentPlaylistItem: null,
  isPlaying: false,
  serverTimeMs: 0,
  positionMs: 0,
  updatedAt: '',
};
const root = document.createElement('div');
const storageKey = 'zoff.tizen.recent-rooms';
const originalUrl = window.location.href;
const originalHistory = window.history.state;
let receive: RoomSSEV3Callback;

beforeEach(() => {
  for (const mock of Object.values(transport)) mock.mockReset();
  window.localStorage.removeItem(storageKey);
  document.body.append(root);
  transport.providers.mockResolvedValue([null, ['youtube', 'soundcloud']]);
  transport.rooms.mockResolvedValue([null, { rooms: [], total: 0 }]);
  transport.read.mockImplementation(async (path: string) => [
    null,
    path === '/room-resolutions' ? room : playback,
  ]);
  transport.playlist.mockResolvedValue([null, { data: [] }]);
  transport.reserve.mockResolvedValue([null, { token: 'reservation' }]);
  transport.create.mockResolvedValue([null, room]);
  transport.subscribe.mockImplementation(
    async (_path: string, _params: unknown, callback: RoomSSEV3Callback) => {
      receive = callback;
      return [null, transport.stop];
    },
  );
});

afterEach(() => {
  render(null, root);
  root.remove();
  window.localStorage.removeItem(storageKey);
  window.history.replaceState(originalHistory, '', originalUrl);
  useRoomStore.getState().reset();
});

async function start(hash: string) {
  window.history.replaceState(originalHistory, '', hash);
  await act(() => render(<TizenApp />, root));
}

async function enterRoom() {
  await page.getByRole('button', { name: /Join or create/ }).click();
  await page.getByRole('textbox', { name: 'Room name' }).fill(room.name);
  await userEvent.keyboard('{Enter}');
}

function notFound() {
  return Object.assign(new Error('Missing'), {
    name: 'HTTPError',
    response: new Response(null, { status: 404 }),
  });
}

it('opens a launch link without discovery and handles updates, reconnect and remote Back', async () => {
  await start('#/?room=caf%C3%A9%20%26%20jazz&type=watch');
  await expect.element(page.getByText(room.name)).toBeVisible();
  expect(transport.read).toHaveBeenCalledWith(
    '/room-resolutions',
    { $search: { name: room.id } },
    { signal: expect.any(AbortSignal) },
  );
  expect(transport.rooms).not.toHaveBeenCalled();
  expect(transport.providers).not.toHaveBeenCalled();
  await expect.poll(() => transport.subscribe.mock.calls.length).toBe(1);
  expect(transport.track).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({
      path: '/caf%C3%A9%20%26%20jazz',
      app_platform: 'tizen',
    }),
  );
  const connected = () =>
    receive([null, { type: 'connected', data: { time: Date.now() } }]);
  await act(() => {
    connected();
    receive([null, { type: 'users_update', data: 7 }]);
  });
  await expect.element(page.getByText('7 watchers')).toBeVisible();
  expect(transport.playlist).toHaveBeenCalledTimes(1);
  await act(connected);
  await expect.poll(() => transport.playlist.mock.calls.length).toBe(2);
  expect(transport.subscribe).toHaveBeenCalledTimes(1);
  await expect.element(page.getByText('7 watchers')).toBeVisible();
  const back = new KeyboardEvent('keydown', {
    keyCode: 10009,
    cancelable: true,
  });
  await act(() => {
    window.dispatchEvent(back);
  });
  expect(back.defaultPrevented).toBe(true);
  await expect
    .element(page.getByRole('button', { name: 'Recent (1)' }))
    .toBeVisible();
  await expect.poll(() => window.location.hash).toBe('#/?type=watch');
  expect(window.localStorage.getItem(storageKey)).toContain(room.name);
  expect(transport.stop).toHaveBeenCalledTimes(1);
  expect(transport.rooms).toHaveBeenCalledExactlyOnceWith(
    '/rooms/public',
    { $search: { from: 0, to: 11, roomType: 'WATCH' } },
    expect.any(Object),
  );
  expect(usePlaybackStore.getState().autoUpdateInterval).toBeNull();
  await act(() => receive([null, { type: 'users_update', data: 99 }]));
  expect(useRoomStore.getState().usersCount).toBe(0);
});

it('coalesces resume with reconnect and cancels the refresh on leave', async () => {
  await start('#/?room=jazz');
  const leave = page.getByRole('button', { name: 'Leave' });
  await expect.element(leave).toBeVisible();
  await expect.poll(() => transport.subscribe.mock.calls.length).toBe(1);
  const connected = () =>
    receive([null, { type: 'connected', data: { time: Date.now() } }]);
  await act(connected);
  let finishRefresh = () => {};
  transport.read.mockClear().mockReturnValueOnce(
    new Promise((resolve) => {
      finishRefresh = () => resolve([null, room]);
    }),
  );

  await act(() => {
    document.dispatchEvent(new Event('visibilitychange'));
    connected();
  });
  expect(transport.read).toHaveBeenCalledTimes(1);
  const options: { signal: AbortSignal } = transport.read.mock.calls[0][2];
  expect(options.signal.aborted).toBe(false);
  await leave.click();
  expect(options.signal.aborted).toBe(true);
  await act(finishRefresh);
  expect(transport.playlist).toHaveBeenCalledTimes(1);
  expect(useRoomStore.getState().room).toBeNull();
  await expect.poll(() => transport.stop.mock.calls.length).toBe(1);
});

it('cancels in-flight suggestions when the room field is cleared', async () => {
  await start('#/');
  await expect.poll(() => transport.rooms.mock.calls.length).toBe(1);
  await page.getByRole('button', { name: /Join or create/ }).click();
  const field = page.getByRole('textbox', { name: 'Room name' });
  let finishSearch = () => {};
  transport.rooms.mockReturnValueOnce(
    new Promise((resolve) => {
      finishSearch = () => resolve([null, { rooms: [], total: 0 }]);
    }),
  );
  await field.fill('jazz');
  await expect.poll(() => transport.rooms.mock.calls.length).toBe(2);
  const options: { signal: AbortSignal } = transport.rooms.mock.calls[1][2];
  expect(options.signal.aborted).toBe(false);
  await field.fill('');
  await expect.poll(() => options.signal.aborted).toBe(true);
  await act(finishSearch);
  expect(transport.rooms).toHaveBeenCalledTimes(2);
});

it('creates only after a missing name and applies the selected TV room type', async () => {
  transport.read.mockResolvedValueOnce([notFound(), null]);
  await start('#/?type=watch');
  await enterRoom();
  await expect
    .element(page.getByRole('button', { name: 'Leave' }))
    .toBeVisible();
  expect(transport.providers).toHaveBeenCalledTimes(1);
  expect(transport.reserve).toHaveBeenCalledExactlyOnceWith(
    '/rooms/reservations',
    null,
    { name: room.name },
    expect.any(Object),
  );
  expect(transport.create).toHaveBeenCalledExactlyOnceWith(
    '/rooms',
    null,
    expect.objectContaining({
      name: room.name,
      roomType: 'WATCH',
      reservationToken: 'reservation',
      settings: expect.objectContaining({ enabledSources: ['youtube'] }),
    }),
    expect.any(Object),
  );
});

it('keeps a failed snapshot separate from a missing room and lets the viewer retry', async () => {
  transport.playlist.mockResolvedValueOnce([notFound(), null]);
  await start('#/');
  await enterRoom();
  await expect
    .element(page.getByRole('alert'))
    .toHaveTextContent('Could not load the room. Try again.');
  expect(transport.reserve).not.toHaveBeenCalled();
  expect(transport.create).not.toHaveBeenCalled();
  await page
    .getByRole('form', { name: 'Room entry' })
    .getByRole('button', { name: 'Join or create' })
    .click();
  await expect.element(page.getByText(room.name)).toBeVisible();
});

it('cancels hidden previews and treats punctuation in a recent room ID as part of its name', async () => {
  const visibility = vi
    .spyOn(document, 'visibilityState', 'get')
    .mockReturnValue('visible');
  const id = 'funk, soul & jazz';
  window.localStorage.setItem(
    storageKey,
    JSON.stringify([{ id, name: 'Funk', roomType: 'MUSIC', visitedAt: 1 }]),
  );
  let finishPreview = () => {};
  transport.read.mockReturnValueOnce(
    new Promise((resolve) => {
      finishPreview = () => resolve([null, playback]);
    }),
  );
  await start('#/');
  await page.getByRole('button', { name: 'Recent (1)' }).click();
  await expect.poll(() => transport.read.mock.calls.length).toBe(1);
  expect(transport.read).toHaveBeenCalledWith(
    '/rooms/{id}/states',
    { id },
    expect.objectContaining({ signal: expect.any(AbortSignal) }),
  );
  const options: { signal: AbortSignal } = transport.read.mock.calls[0][2];
  visibility.mockReturnValue('hidden');
  document.dispatchEvent(new Event('visibilitychange'));
  expect(options.signal.aborted).toBe(true);
  await act(finishPreview);
  visibility.mockReturnValue('visible');
  document.dispatchEvent(new Event('visibilitychange'));
  await expect.poll(() => transport.read.mock.calls.length).toBe(2);
  await page.getByRole('button', { name: 'Watch', exact: true }).click();
  await expect.element(page.getByText('No recent rooms yet')).toBeVisible();
  expect(transport.rooms).toHaveBeenCalledTimes(1);
  expect(transport.providers).not.toHaveBeenCalled();
  visibility.mockRestore();
});

it('generates a Watch room without a name reservation or provider lookup', async () => {
  await start('#/?type=watch');
  await page.getByRole('button', { name: /Generate with AI/ }).click();
  await page
    .getByRole('textbox', { name: 'Playlist description' })
    .fill(' Late night jazz ');
  await userEvent.keyboard('{Enter}');
  await expect
    .element(page.getByRole('button', { name: 'Leave' }))
    .toBeVisible();
  expect(transport.create).toHaveBeenCalledExactlyOnceWith(
    '/rooms/generation',
    null,
    { prompt: 'Late night jazz', roomType: 'WATCH' },
    { signal: expect.any(AbortSignal) },
  );
  expect(transport.reserve).not.toHaveBeenCalled();
  expect(transport.providers).not.toHaveBeenCalled();
});

it('focuses the first available room on launch and uses its inline playback', async () => {
  transport.rooms.mockResolvedValue([
    null,
    {
      rooms: [
        {
          id: room.id,
          name: room.name,
          roomType: room.roomType,
          listenerCount: 1,
          playlistItemCount: 0,
          currentPlaylistItem: null,
        },
      ],
      total: 1,
    },
  ]);
  await start('#/');
  await expect
    .element(page.getByRole('button', { name: 'Join Café & Jazz' }))
    .toHaveFocus();
  expect(transport.read).not.toHaveBeenCalled();
  expect(transport.providers).not.toHaveBeenCalled();
});
