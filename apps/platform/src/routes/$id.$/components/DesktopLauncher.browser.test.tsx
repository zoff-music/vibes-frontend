import {
  createDataRouter,
  RouterProvider,
  readSubmission,
} from '@kasperrt/smolter/preact';
import type {
  DesktopLauncherReply,
  DesktopLauncherRequest,
  RoomV2,
} from '@vibes/models';
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, expect, it, vi } from 'vitest';
import { DesktopLauncher } from './DesktopLauncher';

const room: RoomV2 = {
  id: 'movie night',
  name: 'Movie Night',
  roomType: 'WATCH',
  mode: 'host',
  createdAt: '2026-01-01',
  isGenerating: false,
  generationCount: 0,
  roomGenerationMaxDailyCount: 1,
  roomGenerationMaxExistingPlaylistItems: 20,
  hasPassword: false,
  settings: {
    skipAllowed: true,
    democraticSkip: false,
    skipVoteThreshold: 50,
    maxContinuousAdds: 0,
    removeOnPlay: true,
    allowDuplicates: false,
    enabledSources: ['youtube', 'soundcloud'],
    public: true,
    playlistImport: true,
  },
};

const root = document.createElement('div');
afterEach(() => {
  render(null, root);
  vi.unstubAllGlobals();
});

it('submits to the retained player room from the library and detaches on exit', async () => {
  type Handle = (
    request: DesktopLauncherRequest,
  ) => Promise<DesktopLauncherReply>;
  const disconnect = vi.fn();
  const onLauncherRequest = vi.fn<(_: Handle) => () => void>(() => disconnect);
  vi.stubGlobal('zoffDesktop', { onLauncherRequest });
  const submissions: unknown[] = [];
  const skip = vi.fn(async () => ({
    data: {
      intent: 'skip',
      skip: { voted: true, currentVotes: 1, requiredVotes: 2 },
    },
  }));
  const router = createDataRouter(
    [
      { path: '/library' },
      {
        path: '/:id',
        clientAction: async ({ request, params }) => {
          submissions.push([params.id, await readSubmission(request)]);
          if (submissions.length === 1) {
            return {
              intent: 'search',
              searchResults: [
                {
                  source: 'youtube',
                  id: 'dQw4w9WgXcQ',
                  title: 'Video',
                  publisher: 'Channel',
                  duration: 'PT2M',
                  thumbnailUrl: 'https://example.com/thumbnail.jpg',
                },
              ],
            };
          }
          return {
            intent: 'addPlaylistItem',
            addPlaylistItem: { outcome: 'added' },
          };
        },
      },
    ],
    { url: new URL('/library', location.origin).href },
  );
  const mount = (canSkip: boolean) => {
    act(() => {
      render(
        <RouterProvider router={router}>
          <DesktopLauncher
            room={room}
            providers={['youtube', 'soundcloud']}
            canAdd
            canSkip={canSkip}
            isSkipping={false}
            hasItem
            skip={skip}
          />
        </RouterProvider>,
        root,
      );
    });
  };
  mount(false);
  const handle = onLauncherRequest.mock.calls[0][0];
  const run = (command: DesktopLauncherRequest['command']) =>
    handle({
      id: 42,
      roomId: room.id,
      expiresAt: Date.now() + 15_000,
      command,
    });
  expect(await run({ action: 'status' })).toEqual({
    room: room.name,
    sources: ['youtube'],
  });
  expect(await run({ action: 'skip' })).toHaveProperty('error');
  expect(skip).not.toHaveBeenCalled();
  const search = await run({ action: 'search', query: 'video' });
  if (!('items' in search)) throw new Error('Expected search results');
  mount(true);
  expect(await run({ action: 'add', value: search.items[0].id })).toEqual({
    message: 'Added Video to Movie Night',
  });
  expect(submissions).toEqual([
    [room.id, { intent: 'search', provider: 'youtube', prompt: 'video' }],
    [
      room.id,
      {
        intent: 'addPlaylistItem',
        playlistItem: {
          sourceType: 'youtube',
          sourceId: 'dQw4w9WgXcQ',
          title: 'Video',
          publisher: 'Channel',
          duration: 120,
          thumbnailUrl: 'https://example.com/thumbnail.jpg',
        },
      },
    ],
  ]);
  expect(await run({ action: 'skip' })).toEqual({
    message: 'Skip vote added (1/2)',
  });
  expect(skip).toHaveBeenCalledOnce();
  expect(router.getSnapshot().url).toBe(
    new URL('/library', location.origin).href,
  );
  act(() => render(null, root));
  expect(disconnect).toHaveBeenCalledOnce();
  expect(await run({ action: 'skip' })).toHaveProperty('error');
  expect(skip).toHaveBeenCalledOnce();
  router.dispose();
});
