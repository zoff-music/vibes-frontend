import type { PlaylistItem } from '@vibes/models';
import { render } from 'preact';
import { afterEach, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import '../../../root/embed.css';
import type { EmbedLoaderData, EmbedOptions } from '../loader';
import { EmbedPlaylist } from './playlist';
import { EmbedRoomView } from './room-view';

vi.mock('@kasperrt/smolter/preact', () => ({
  useFetcher: () => ({ state: 'idle' }),
  useRevalidator: () => vi.fn(),
}));
vi.mock('@vibes/api', () => ({
  useRoomEventsV3: vi.fn(),
  createApiClient: () => ({ v3: {} }),
}));
// Keep the real provider selection and layout, without streaming from YouTube in CI.
vi.mock('@vibes/ui/web/player/VideoPlayer', () => ({
  VideoPlayer: () => <iframe title="Video" className="h-full w-full" />,
}));

const track: PlaylistItem = {
  id: 'now',
  title: 'Current video',
  sourceType: 'youtube',
  sourceId: 'test',
  publisher: 'Artist',
  thumbnailUrl: 'data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=',
  duration: 180,
  addedAt: '2026-01-01T00:00:00Z',
  voteCount: 0,
};
const root = document.createElement('div');
root.className = 'h-screen';

function showRoom(options: Partial<EmbedOptions>) {
  const loaderData: EmbedLoaderData = {
    roomId: 'cinema',
    room: {
      id: 'cinema',
      name: 'Cinema',
      mode: 'server',
      roomType: 'WATCH',
      createdAt: track.addedAt,
      hasPassword: false,
      isGenerating: false,
      generationCount: 0,
      roomGenerationMaxDailyCount: 5,
      roomGenerationMaxExistingPlaylistItems: 60,
      settings: {
        skipAllowed: true,
        democraticSkip: true,
        skipVoteThreshold: 0.5,
        maxContinuousAdds: 0,
        removeOnPlay: false,
        allowDuplicates: true,
        enabledSources: ['youtube'],
        public: true,
        playlistImport: true,
      },
    },
    providers: ['youtube'],
    playback: {
      currentPlaylistItem: track,
      isPlaying: false,
      positionMs: 0,
      serverTimeMs: Date.now(),
      updatedAt: track.addedAt,
    },
    playlistItems: [track, { ...track, id: 'next', title: 'Next video' }],
    options: {
      autoplay: false,
      player: true,
      playlist: true,
      skip: true,
      vote: true,
      theme: 'dark',
      ...options,
    },
  };
  document.body.append(root);
  render(<EmbedRoomView loaderData={loaderData} />, root);
}

afterEach(() => {
  render(null, root);
  root.remove();
});

it('preserves voting controls across a queue reorder and retires removed rows', async () => {
  const next = { ...track, id: 'next', title: 'Next video' };
  const onVote = vi.fn();
  const show = (items: PlaylistItem[]) => {
    render(
      <EmbedPlaylist playlistItems={items} votingEnabled onVote={onVote} />,
      root,
    );
  };
  document.body.append(root);
  show([track, next]);
  const vote = page.getByRole('button', { name: /Vote for Next video/ });
  const button = vote.element();
  await vote.click();
  expect(onVote).toHaveBeenCalledExactlyOnceWith(next.id);

  show([{ ...next, voteCount: 1 }, track]);
  expect(vote.element()).toBe(button);
  expect(root.querySelector('li')?.contains(button)).toBe(true);
  await expect.element(vote).toHaveAccessibleName(/1 vote$/);
  show([track]);
  await expect.poll(() => button.isConnected).toBe(false);
  expect(root.querySelectorAll('li')).toHaveLength(1);
});

it.each([
  { width: 980, height: 500, playlist: true },
  { width: 560, height: 315, playlist: true },
  { width: 390, height: 540, playlist: true },
  { width: 640, height: 360, playlist: false },
])(
  'keeps the player clear of the queue at $width × $height',
  async ({ width, height, playlist }) => {
    await page.viewport(width, height);
    showRoom({ playlist });
    const player = page.getByTitle('Video');
    await expect.element(player).toBeVisible();
    const frame = player.element().getBoundingClientRect();
    expect(frame.width).toBeGreaterThanOrEqual(200);
    expect(frame.height).toBeGreaterThanOrEqual(200);
    expect(frame.right).toBeLessThanOrEqual(width);
    expect(frame.bottom).toBeLessThanOrEqual(height);
    const title = page.getByRole('heading', { name: track.title });
    await expect.element(title).toBeVisible();
    const bounds = title.element().getBoundingClientRect();
    expect(bounds.top).toBeGreaterThanOrEqual(frame.bottom);
    expect(bounds.bottom).toBeLessThanOrEqual(height);
    const vote = page.getByRole('button', { name: /Vote for Next video/ });
    if (playlist) {
      await expect.element(vote).toBeVisible();
      const queue = vote.element().closest('section')?.getBoundingClientRect();
      expect(
        queue && (queue.left >= frame.right || queue.top >= bounds.bottom),
      ).toBe(true);
    } else {
      await expect.element(vote).not.toBeInTheDocument();
    }
    await page.getByRole('button', { name: 'Play', exact: true }).click();
    await expect
      .element(page.getByRole('button', { name: 'Pause' }))
      .toBeVisible();
  },
);

it('omits the player and voting controls in a read-only playlist', async () => {
  await page.viewport(340, 545);
  showRoom({ player: false, vote: false, skip: false });
  await expect.element(page.getByText('Next video')).toBeVisible();
  expect(root.querySelector('iframe,button')).toBeNull();
});
