import { createDataRouter, RouterProvider } from '@kasperrt/smolter/preact';
import type { PublicRoomV3 } from '@vibes/models';
import {
  roomLibraryPage,
  savedRooms,
  useRoomLibraryStore,
} from '@vibes/shared/room-library';
import { render } from 'preact';
import { afterEach, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { roomTabPreference } from '../../../utils/roomDiscovery';
import { clientLoader } from '../../resources.summaries/clientLoader';
import { RoomDiscovery } from './RoomDiscovery';

type ApiModule = typeof import('@vibes/api');

const summaries = vi.hoisted(() =>
  vi.fn(async () => ({ rooms: [], failed: false })),
);
vi.mock('@vibes/api', async (importOriginal) => ({
  ...(await importOriginal<ApiModule>()),
  getRoomSummaries: summaries,
}));
const root = document.createElement('div');
const rooms = Array.from({ length: 25 }, (_, index) => ({
  id: `saved-${index}`,
  name: `Saved ${index}`,
  roomType: 'MUSIC' as const,
  visitedAt: 25 - index,
  favourite: true,
  admin: true,
}));

afterEach(() => {
  render(null, root);
  root.remove();
  useRoomLibraryStore.setState({ rooms: [] });
  for (const scope of ['music', 'explore']) {
    // biome-ignore lint/suspicious/noDocumentCookie: Remove the test's tab preferences.
    document.cookie = `zoff-room-tab-${scope}=; Path=/; Max-Age=0`;
  }
});

it('previews only the first six in each saved list, keeping counts and the full list link', async () => {
  useRoomLibraryStore.setState({ rooms });
  const publicRooms: PublicRoomV3[] = [
    {
      id: 'public',
      name: 'Public',
      roomType: 'WATCH',
      listenerCount: 3,
      playlistItemCount: 4,
    },
  ];
  const first = roomLibraryPage(
    { entries: savedRooms(rooms) },
    { tab: 'public', publicRooms, preview: true },
  );
  const requests: URL[] = [];
  const router = createDataRouter(
    [
      { path: '/' },
      {
        path: '/resources/summaries',
        clientLoader: (args) => {
          requests.push(new URL(args.request.url));
          return clientLoader({
            ...args,
            serverLoader: async () => {
              throw new Error('Unexpected server loader call');
            },
          });
        },
      },
      { path: '/rooms/explore' },
    ],
    { url: new URL('/', location.origin).href },
  );
  document.body.append(root);
  render(
    <RouterProvider router={router}>
      <RoomDiscovery
        initial={{
          tab: 'public',
          publicRooms,
          library: { ...first, rooms: [], failed: false },
        }}
        onJoinRoom={vi.fn()}
      />
    </RouterProvider>,
    root,
  );
  for (const [name, tab] of [
    ['Recent', 'recent'],
    ['Favourites', 'favourites'],
    ['My Rooms', 'mine'],
  ]) {
    await page.getByRole('tab', { name, exact: false }).click();
    const results = page.getByRole('region', { name: `${tab} rooms` });
    await expect.element(results).toHaveAttribute('aria-busy', 'false');
    expect(results.element().querySelectorAll('a')).toHaveLength(6);
    expect(results.element().querySelector('a')?.getAttribute('href')).toBe(
      '/saved-0',
    );
    expect(results.element().textContent).toContain('Saved 5');
    expect(
      page.getByRole('tab', { name, exact: false }).element().textContent,
    ).toContain('25');
    expect(root.querySelector('nav')).toBeNull();
    expect(roomTabPreference(document.cookie, 'EXPLORE')).toBe(tab);
    expect(
      page
        .getByRole('link', { name: 'See all rooms' })
        .element()
        .getAttribute('href'),
    ).toBe(new URL('/rooms/explore', location.origin).href);
    expect(summaries).toHaveBeenLastCalledWith(
      expect.anything(),
      savedRooms(rooms.slice(0, 6)),
      expect.any(AbortSignal),
    );
  }
  expect(requests.length).toBeGreaterThanOrEqual(3);
  expect(
    requests.every(
      ({ searchParams }) =>
        searchParams.get('preview') === '1' && !searchParams.has('from'),
    ),
  ).toBe(true);
});
