import { plausibleClient } from '@vibes/api';
import type { RoomV2 } from '@vibes/models';
import { DEFAULT_ROOM_SETTINGS } from '@vibes/shared';
import { render } from 'preact';
import { afterEach, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { useTvActivity } from '@/hooks/use-tv-activity';
import { tvApi } from '@/lib/api';
import { TizenRoomControls } from './tizen-room-controls';

const root = document.createElement('div');
afterEach(() => {
  render(null, root);
  root.remove();
  vi.restoreAllMocks();
});

function PlaybackActivity() {
  useTvActivity('Café & Jazz');
  return null;
}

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
    const track = vi
      .spyOn(plausibleClient, 'trackPageview')
      .mockResolvedValue();
    const post = vi.spyOn(tvApi.v2, 'post');
    document.body.append(root);
    post.mockResolvedValue([
      null,
      {
        action: 'skip',
        skipped: false,
        voted: true,
        alreadyVoted: false,
        currentVotes: 1,
        requiredVotes: 2,
        nextPlaylistItem: null,
        playback: {
          currentPlaylistItem: null,
          isPlaying: false,
          positionMs: 0,
          serverTimeMs: 0,
          updatedAt: '',
        },
      },
    ]);
    render(
      <>
        <PlaybackActivity />
        <TizenRoomControls
          room={room}
          roomId={room.id}
          hasCurrentItem
          onLeave={vi.fn()}
        />
      </>,
      root,
    );
    await expect
      .poll(() => track.mock.calls)
      .toEqual([
        [
          {
            app_platform: 'tizen',
            app_version: expect.any(String),
            device_class: 'tv',
            path: '/caf%C3%A9%20%26%20jazz',
            surface: 'tv',
          },
        ],
      ]);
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
  },
);
