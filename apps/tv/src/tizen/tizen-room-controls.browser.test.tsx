import { createDataRouter, RouterProvider } from '@kasperrt/smolter/preact';
import type { RoomV2 } from '@vibes/models';
import { DEFAULT_ROOM_SETTINGS } from '@vibes/shared';
import { render } from 'preact';
import { afterEach, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { clientAction } from './routes/_index/clientAction';
import { shouldRevalidate } from './routes/_index/shouldRevalidate';
import { TizenRoomControls } from './tizen-room-controls';

const post = vi.hoisted(() => vi.fn());
vi.mock('./api', () => ({ tizenApi: { v2: { post } } }));

const root = document.createElement('div');
afterEach(() => {
  render(null, root);
  root.remove();
  post.mockReset();
});

it.each([true, false])(
  'respects TV skip permission %s on the current session',
  async (skipAllowed) => {
    const room: RoomV2 = {
      id: 'café & jazz',
      name: 'Café & Jazz',
      roomType: 'MUSIC',
      mode: 'server',
      createdAt: '2026-01-01',
      isGenerating: false,
      generationCount: 0,
      roomGenerationMaxDailyCount: 2,
      roomGenerationMaxExistingPlaylistItems: 59,
      hasPassword: false,
      settings: { ...DEFAULT_ROOM_SETTINGS, skipAllowed },
    };
    const router = createDataRouter(
      [{ path: '/', clientAction, shouldRevalidate }],
      { url: new URL('/?room=cafe', location.origin).href },
    );
    document.body.append(root);
    post.mockResolvedValue([
      null,
      { voted: true, currentVotes: 1, requiredVotes: 2 },
    ]);
    render(
      <RouterProvider router={router}>
        <TizenRoomControls
          room={room}
          roomId={room.id}
          hasCurrentItem
          onLeave={vi.fn()}
        />
      </RouterProvider>,
      root,
    );
    const button = page.getByRole('button', { name: 'Skip' });
    if (!skipAllowed) {
      await expect.element(button).toBeDisabled();
      expect(post).not.toHaveBeenCalled();
      return;
    }

    await button.click();
    await expect
      .element(page.getByRole('status'))
      .toHaveTextContent('Skip vote recorded (1/2).');
    expect(post).toHaveBeenCalledExactlyOnceWith(
      '/rooms/{id}/skips',
      { id: room.id },
      {},
      { signal: expect.any(AbortSignal) },
    );
    await expect.element(button).toBeDisabled();
    expect(router.getSnapshot().url).toContain('?room=cafe');
  },
);
