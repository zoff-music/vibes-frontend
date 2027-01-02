import { useRoomStore } from '@vibes/shared';
import {
  usePersistentPlayerStore,
  useRoomLibraryStore,
} from '@vibes/shared/room-library';
import { render } from 'preact';
import { afterEach, expect, it, vi } from 'vitest';
import { room } from '../tests/room';
import { App } from './App';
import { readLibrary } from './requests/library';
import { readRoom } from './requests/room';
import { navigate } from './utils/navigation';

type ApiModule = typeof import('@vibes/api');

vi.mock('@vibes/api', async (importOriginal) => ({
  ...(await importOriginal<ApiModule>()),
  useRoomEventsV3: vi.fn(),
}));
vi.mock('@vibes/api/browserAnalytics', () => ({
  trackBrowserPlayback: vi.fn(),
}));
vi.mock('./requests/createRoom', () => ({
  readSources: async () => ['youtube'],
  suggestRooms: async () => [],
  reserveName: async () => ({ status: 'idle' }),
}));
vi.mock('./requests/profile', () => ({
  requestProfile: async () => ({ profile: { name: 'Desktop' } }),
}));
vi.mock('./requests/remote', () => ({ readRemote: async () => null }));
vi.mock('./requests/library', () => ({
  readLibrary: vi.fn(async () => ({
    rooms: [],
    publicTotal: 0,
    totalRooms: 0,
    error: null,
  })),
}));
vi.mock('./requests/room', () => ({
  readRoom: vi.fn(),
  sendRoomCommand: vi.fn(),
}));

type RoomReply = Awaited<ReturnType<typeof readRoom>>;
const ready: RoomReply = {
  status: 'ready',
  session: { room, playlistItems: [], providers: ['youtube'] },
};
const root = document.createElement('div');
const originalUrl = location.href;
const originalTitle = document.title;
const path = `/${encodeURIComponent(room.id)}`;

function mount(url: string, floating = false) {
  history.replaceState(null, '', url);
  document.body.append(root);
  render(<App floating={floating} />, root);
}

afterEach(() => {
  render(null, root);
  root.remove();
  usePersistentPlayerStore.getState().setActiveRoomId(null);
  useRoomLibraryStore.setState({ rooms: [] });
  history.replaceState(null, '', originalUrl);
  document.title = originalTitle;
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

it('keeps the current player across panel and library changes and ignores late room replies', async () => {
  let finish: (result: RoomReply) => void = () => {};
  vi.mocked(readRoom)
    .mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          finish = resolve;
        }),
    )
    .mockResolvedValueOnce(ready);
  mount('/library');
  await vi.waitFor(() => expect(root.textContent).toContain('No public rooms'));
  navigate('/library#recent');
  navigate('/first');
  await vi.waitFor(() => expect(readRoom).toHaveBeenCalledTimes(1));
  const signal = vi.mocked(readRoom).mock.calls[0][1];
  navigate(path);
  await vi.waitFor(() =>
    expect(useRoomStore.getState().room?.id).toBe(room.id),
  );
  expect(signal.aborted).toBe(true);
  finish({ status: 'missing' });
  window.dispatchEvent(new CustomEvent('zoff-command', { detail: 'settings' }));
  await vi.waitFor(() => expect(location.pathname).toBe(`${path}/settings`));
  expect(location.search).toBe('?tab=general');
  await vi.waitFor(() =>
    expect(
      root.querySelector('[role="dialog"][aria-label="Settings"]'),
    ).not.toBeNull(),
  );
  window.dispatchEvent(new CustomEvent('zoff-command', { detail: 'library' }));
  await vi.waitFor(() => expect(readLibrary).toHaveBeenCalledTimes(2));
  expect(usePersistentPlayerStore.getState().activeRoomId).toBe(room.id);
  navigate(path);
  await vi.waitFor(() => expect(document.title).toBe(room.name));
  expect(readRoom).toHaveBeenCalledTimes(2);
  render(null, root);
  expect(useRoomStore.getState().room).toBeNull();
  await vi.waitFor(() =>
    expect(vi.mocked(readRoom).mock.calls[1][1].aborted).toBe(true),
  );
});

it('retries a failed room in a floating window without opening the library', async () => {
  vi.mocked(readRoom)
    .mockResolvedValueOnce({
      status: 'failed',
      response: new Response(null, { status: 429 }),
    })
    .mockResolvedValueOnce(ready);
  mount(path, true);
  await vi.waitFor(() =>
    expect(root.textContent).toContain('Too many requests'),
  );
  root.querySelector('button')?.click();
  await vi.waitFor(() =>
    expect(useRoomStore.getState().room?.id).toBe(room.id),
  );
  expect(readRoom).toHaveBeenCalledTimes(2);
  expect(readLibrary).not.toHaveBeenCalled();
});

it('keeps only the first six favourite shortcuts and opens the full paged library', async () => {
  useRoomLibraryStore.setState({
    rooms: Array.from({ length: 22 }, (_, index) => ({
      id: `shortcut-${index}`,
      name: `Room ${index}`,
      roomType: 'MUSIC',
      favourite: true,
      visitedAt: 0,
      admin: false,
    })),
  });
  mount('/library');
  const links = () => root.querySelectorAll('aside a[href^="/shortcut-"]');
  await vi.waitFor(() => expect(links()).toHaveLength(6));
  expect(links()[5].getAttribute('href')).toBe('/shortcut-5');
  expect(
    root.querySelector('aside button[aria-label="Next favourites"]'),
  ).toBeNull();
  const full = Array.from(
    root.querySelectorAll<HTMLAnchorElement>('aside a'),
  ).find((link) => link.textContent === 'See all favourites');
  expect(full?.getAttribute('href')).toBe('/library?tab=favourites');
  full?.click();
  await vi.waitFor(() => expect(location.search).toBe('?tab=favourites'));
  await vi.waitFor(() => expect(root.textContent).toContain('Page 1 of 2'));
});

it('opens a resolved room without losing the current query or fragment', async () => {
  vi.mocked(readRoom)
    .mockResolvedValueOnce({ status: 'resolved', id: room.id })
    .mockResolvedValueOnce(ready);
  mount('/old%20name?view=party#queue');
  await vi.waitFor(() =>
    expect(useRoomStore.getState().room?.id).toBe(room.id),
  );
  expect(location.pathname).toBe(path);
  expect(location.search).toBe('?view=party');
  expect(location.hash).toBe('#queue');
  expect(vi.mocked(readRoom).mock.calls.map(([id]) => id)).toEqual([
    'old name',
    room.id,
  ]);
});

it('opens a missing Watch room in the native creation form and handles trailing slashes', async () => {
  vi.mocked(readRoom).mockResolvedValueOnce({ status: 'missing' });
  mount('/library/');
  await vi.waitFor(() => expect(root.textContent).toContain('No public rooms'));
  expect(readRoom).not.toHaveBeenCalled();
  navigate('/my%20room?type=watch');
  await vi.waitFor(() => expect(root.textContent).toContain('New Watch Room'));
  expect(location.pathname).toBe('/rooms/create');
  expect(new URLSearchParams(location.search).get('name')).toBe('my room');
  navigate('/rooms/create/?type=watch');
  await vi.waitFor(() => expect(root.textContent).toContain('New Watch Room'));
  expect(readRoom).toHaveBeenCalledTimes(1);
});
