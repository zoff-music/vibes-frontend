import type { PlaylistItem } from '@vibes/models';
import type {} from '@vitest/browser-playwright';
import '@vibes/tailwind/styles.css';
import { render } from 'preact';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { page, server } from 'vitest/browser';
import { EmbedQueuePlaylistItem } from './EmbedItem';
import { QueueItem } from './QueueItem';

const item: PlaylistItem = {
  id: '0',
  title: 'Track 0',
  publisher: 'Artist 0',
  duration: 180,
  sourceType: 'youtube',
  sourceId: 'test',
  thumbnailUrl: 'data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=',
  addedAt: '2026-01-01T00:00:00Z',
  voteCount: 0,
};
let root: HTMLDivElement;
beforeEach(() => {
  root = document.createElement('div');
  document.body.append(root);
});
afterEach(() => {
  render(null, root);
  root.remove();
});

it.each(['youtube', 'soundcloud'] as const)(
  'keeps the %s link tappable above the vote button in a narrow queue',
  async (sourceType) => {
    await page.viewport(320, 740);
    render(
      <QueueItem
        playlistItem={{
          ...item,
          sourceType,
          ...(sourceType === 'soundcloud' && {
            providerUrl: 'https://soundcloud.com/example/track',
          }),
        }}
        position={1}
        onVote={vi.fn()}
        onRemove={vi.fn()}
        isAdmin
      />,
      root,
    );

    const link = page.getByRole('link', { name: /^Open Track 0 on/ }).element();
    const { left, top, width, height } = link.getBoundingClientRect();
    expect(width).toBeGreaterThanOrEqual(24);
    expect(height).toBeGreaterThanOrEqual(24);
    for (const y of [top + 1, top + height - 1]) {
      expect(document.elementFromPoint(left + width / 2, y)).toBe(link);
    }
  },
);

it('keeps embed votes readable without leaving a disabled action or moving rows', async () => {
  await page.viewport(340, 545);
  const onVote = vi.fn();
  const showRow = (votingEnabled: boolean, voteCount: number) => {
    render(
      <EmbedQueuePlaylistItem
        playlistItem={{ ...item, voteCount }}
        votingEnabled={votingEnabled}
        onVote={onVote}
      />,
      root,
    );
  };

  showRow(true, 0);
  const vote = page.getByRole('button', {
    name: 'Vote for Track 0 by Artist 0, 0 votes',
  });
  await vote.click();
  expect(onVote).toHaveBeenCalledExactlyOnceWith(item.id);
  const height = root.offsetHeight;
  expect(height).toBeGreaterThanOrEqual(44);
  showRow(false, 1);
  expect(root.querySelector('button')).toBeNull();
  expect(root.textContent).toContain('1 vote');
  expect(root.offsetHeight).toBe(height);
  expect(root.scrollWidth).toBe(root.clientWidth);
});

it('keeps removal reachable and orders delete before vote', async () => {
  const touch = server.config.name === 'ui-browser-touch';
  await page.viewport(728, 800);
  expect(window.matchMedia('(hover: hover) and (pointer: fine)').matches).toBe(
    !touch,
  );
  const onVote = vi.fn();
  render(
    <>
      <button type="button">Outside queue</button>
      <QueueItem
        playlistItem={item}
        position={1}
        onVote={onVote}
        onRemove={vi.fn()}
        isAdmin
      />
    </>,
    root,
  );
  // Establish the idle state before checking hover and keyboard disclosure.
  await page.getByRole('button', { name: 'Outside queue' }).hover();
  const remove = root.querySelector<HTMLButtonElement>(
    'button[aria-label^="Remove"]',
  );
  const vote = root.querySelector<HTMLElement>(
    'span[aria-hidden="true"].tabular-nums',
  );
  const attribution = root.querySelector<HTMLElement>(
    '[data-provider-clearspace]',
  );
  expect(remove).not.toBeNull();
  expect(vote).not.toBeNull();
  expect(attribution).not.toBeNull();
  if (!remove || !vote || !attribution || !remove.parentElement) return;
  const removal = remove.parentElement;
  await expect
    .poll(() => getComputedStyle(removal).opacity)
    .toBe(touch ? '1' : '0');
  const voteBounds = vote.getBoundingClientRect();
  const attributionBounds = attribution.getBoundingClientRect();
  expect(remove.getBoundingClientRect().right).toBeLessThanOrEqual(
    voteBounds.left,
  );
  expect(attributionBounds.right).toBeLessThanOrEqual(
    remove.getBoundingClientRect().left + 1,
  );
  expect(getComputedStyle(attribution).opacity).toBe('1');
  remove.focus();
  expect(getComputedStyle(removal).opacity).toBe('1');
  remove.blur();
  const voteButton = page.getByRole('button', {
    name: /^Vote for Track 0 by/,
  });
  const buttonBounds = voteButton.element().getBoundingClientRect();
  const position = {
    x: voteBounds.left + voteBounds.width / 2 - buttonBounds.left,
    y: voteBounds.top + voteBounds.height / 2 - buttonBounds.top,
  };
  await voteButton.hover({ position });
  await expect.poll(() => getComputedStyle(removal).opacity).toBe('1');
  await voteButton.click({ position });
  expect(onVote).toHaveBeenCalledExactlyOnceWith('0');
});
