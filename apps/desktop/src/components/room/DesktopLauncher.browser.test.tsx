import type {
  DesktopLauncherReply,
  DesktopLauncherRequest,
  RoomCommandInput,
} from '@vibes/models';
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, expect, it, vi } from 'vitest';
import { room } from '../../../tests/room';
import { DesktopLauncher } from './DesktopLauncher';

const sendRoomCommand = vi.hoisted(() => vi.fn());
vi.mock('../../requests/room', () => ({ sendRoomCommand }));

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
      intent: 'skip' as const,
      skip: {
        action: 'skip' as const,
        voted: true,
        skipped: false,
        alreadyVoted: false,
        nextPlaylistItem: null,
        playback: {
          currentPlaylistItem: null,
          isPlaying: false,
          positionMs: 0,
          serverTimeMs: 1,
          updatedAt: '2026-01-01T00:00:00Z',
        },
        currentVotes: 1,
        requiredVotes: 2,
      },
    },
  }));
  const url = location.href;
  sendRoomCommand.mockImplementation(
    async (id: string, body: RoomCommandInput) => {
      submissions.push([id, body]);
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
  );
  const mount = (canSkip: boolean) => {
    act(() => {
      render(
        <DesktopLauncher
          room={room}
          providers={['youtube', 'soundcloud']}
          canAdd
          canSkip={canSkip}
          isSkipping={false}
          hasItem
          skip={skip}
        />,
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
  expect(location.href).toBe(url);
  act(() => render(null, root));
  expect(disconnect).toHaveBeenCalledOnce();
  expect(await run({ action: 'skip' })).toHaveProperty('error');
  expect(skip).toHaveBeenCalledOnce();
});
