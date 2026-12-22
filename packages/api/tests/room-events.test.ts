import { expect, test, vi } from 'vitest';
import { createApiV3ClientWithBaseUrl } from '../src/client';
import { subscribeRoomUpdatesV3 } from '../src/roomEvents';

test.each(['changes', 'none'] as const)(
  'sends the %s queue selection and explicitly disables member details',
  async (playlist) => {
    const requests: Request[] = [];
    const client = createApiV3ClientWithBaseUrl('https://example.test', {
      customHeaders: { 'X-Zoff-Embed': 'true' },
      fetcher: async (request) => {
        requests.push(request);
        const stream = new ReadableStream<Uint8Array>({
          start(controller) {
            const event =
              playlist === 'changes'
                ? 'event: playlist_changed\ndata: true\n\n'
                : 'event: users_update\ndata: 4\n\n';
            controller.enqueue(new TextEncoder().encode(event));
            request.signal.addEventListener('abort', () => controller.close(), {
              once: true,
            });
          },
        });
        return new Response(stream, {
          headers: { 'Content-Type': 'text/event-stream' },
        });
      },
    });
    const onPlaylistChanged = vi.fn();
    const onUsersUpdate = vi.fn();
    const [error, stop] = await subscribeRoomUpdatesV3(
      client,
      'lounge',
      { onPlaylistChanged, onUsersUpdate },
      { playlist, members: false },
    );
    expect(error).toBeNull();
    await expect
      .poll(
        () =>
          onPlaylistChanged.mock.calls.length + onUsersUpdate.mock.calls.length,
      )
      .toBe(1);
    stop?.();
    expect(requests).toHaveLength(1);
    const url = new URL(requests[0].url);
    expect(url.pathname).toBe('/api/v3/rooms/lounge/events');
    expect(Object.fromEntries(url.searchParams)).toEqual({
      playlist,
      members: 'false',
    });
    expect(requests[0].headers.get('X-Zoff-Embed')).toBe('true');
    if (playlist === 'changes')
      expect(onPlaylistChanged).toHaveBeenCalledOnce();
    else expect(onUsersUpdate).toHaveBeenCalledWith(4);
  },
);
