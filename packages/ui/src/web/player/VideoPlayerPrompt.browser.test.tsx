import type { PlaylistItem } from '@vibes/models';
import { usePlaybackStore } from '@vibes/shared';
import '@vibes/tailwind/styles.css';
import { render } from 'preact';
import { useRef, useState } from 'preact/compat';
import { afterEach, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { faults, installYouTube, sample } from '../../../tests/players/sdk';
import { PlayerLoading } from '../components/PlayerLoading';
import { VideoPlayer } from './VideoPlayer';

const song: PlaylistItem = {
  id: 'current',
  sourceId: 'video',
  sourceType: 'youtube',
  title: 'A longer song title wrapping onto the second line',
  publisher: 'Artist',
  duration: 240,
  thumbnailUrl: 'data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=',
  addedAt: '2026-01-01T00:00:00Z',
};

function PreparedVideo() {
  const playPromptRef = useRef<(() => void) | null>(null);
  const [blocked, setBlocked] = useState(false);
  const [visible, setVisible] = useState(false);
  return (
    <>
      <VideoPlayer
        fill
        allowUnmutedAutoplay
        playPromptRef={playPromptRef}
        onNeedsUserGestureChange={setBlocked}
        onVideoVisibleChange={setVisible}
      />
      {!visible && (
        <PlayerLoading
          playlistItem={song}
          {...(blocked && { onPlay: () => playPromptRef.current?.() })}
        />
      )}
    </>
  );
}

let root: HTMLDivElement;
afterEach(() => {
  render(null, root);
  root.remove();
  delete window.YT;
  delete document.documentElement.dataset.playbackGestureUnlocked;
  faults.blocked = true;
  vi.restoreAllMocks();
});

it.each([200, 390])(
  'keeps the prepared player and artwork when autoplay is blocked at %ipx',
  async (width) => {
    await page.viewport(width, 640);
    root = document.createElement('div');
    root.className = width === 200 ? 'relative h-50' : 'relative h-80';
    document.body.append(root);
    // Keep the real player lifecycle. The fixture SDK owns a local blank iframe.
    installYouTube();
    vi.spyOn(HTMLIFrameElement.prototype, 'src', 'set').mockImplementation(
      function (this: HTMLIFrameElement) {
        this.setAttribute('src', 'about:blank');
      },
    );
    usePlaybackStore.getState().setPlaybackState(
      {
        currentPlaylistItem: song,
        isPlaying: true,
        positionMs: 12_000,
        updatedAt: new Date().toISOString(),
        serverTimeMs: Date.now(),
      },
      'server',
    );
    render(<PreparedVideo />, root);
    const cover = root.querySelector('img');
    expect(cover).not.toBeNull();
    const top = cover?.getBoundingClientRect().top;
    const prompt = page.getByRole('button', { name: 'Click to play' });
    await expect.element(prompt).toBeVisible();
    const frame = root.querySelector('iframe');
    expect(frame).not.toBeNull();
    expect(sample('youtube').paused).toBe(true);
    expect(root.querySelector('img')).toBe(cover);
    expect(cover?.getBoundingClientRect().top).toBe(top);
    expect(root.querySelector('[role="status"]')).toBeNull();
    const bounds = prompt.element().getBoundingClientRect();
    expect(bounds.height).toBeGreaterThanOrEqual(44);
    expect(bounds.bottom).toBeLessThanOrEqual(
      root.getBoundingClientRect().bottom,
    );

    faults.blocked = false;
    await prompt.click();
    await expect.poll(() => sample('youtube').paused).toBe(false);
    expect(sample('youtube').position).toBeGreaterThanOrEqual(12_000);
    expect(sample('youtube').muted).toBe(false);
    await expect.poll(() => root.querySelector('img')).toBeNull();
    expect(root.querySelector('iframe')).toBe(frame);
  },
);
