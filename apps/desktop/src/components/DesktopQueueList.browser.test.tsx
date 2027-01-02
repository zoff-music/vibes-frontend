import type { PlaylistItem } from '@vibes/models';
import { createRef, render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, expect, it, vi } from 'vitest';
import '../index.css';
import { QUEUE_ROW_HEIGHT } from '../hooks/useQueueAdvance';
import { DesktopQueueList } from './DesktopQueueList';

const root = document.createElement('div');
const items: PlaylistItem[] = Array.from({ length: 3500 }, (_, index) => ({
  id: String(index),
  title: `Song ${index}`,
  sourceId: String(index),
  sourceType: 'youtube',
  publisher: 'Test',
  thumbnailUrl:
    'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180"/>',
  duration: 213,
  addedAt: '2026-12-01T00:00:00Z',
  voteCount: 0,
}));

afterEach(() => {
  render(null, root);
  root.remove();
  delete document.documentElement.dataset.shell;
});

it('measures the inspector before loading covers and keeps the last row usable after a long scroll', async () => {
  document.documentElement.dataset.shell = 'desktop';
  document.body.append(root);
  const scrollRef = createRef<HTMLDivElement>();
  const vote = vi.fn();
  act(() =>
    render(
      <div
        ref={scrollRef}
        className="overflow-y-auto"
        style={{ height: QUEUE_ROW_HEIGHT * 5 }}
      >
        <DesktopQueueList
          playlistItems={items}
          playingId={null}
          scrollRef={scrollRef}
          itemLabel="song"
          votingPlaylistItemId={null}
          onVote={vote}
          onRemove={vi.fn()}
          onAdd={vi.fn()}
        />
      </div>,
      root,
    ),
  );

  const scroller = scrollRef.current;
  if (!scroller) throw new Error('Missing queue viewport');
  const covers = () => scroller.querySelectorAll('img[data-artwork]').length;
  expect(covers()).toBe(9);
  const row = scroller.querySelector('.desktop-queue-row');
  expect(row?.getBoundingClientRect().height).toBe(QUEUE_ROW_HEIGHT);
  expect(scroller.scrollHeight).toBe(items.length * QUEUE_ROW_HEIGHT);
  scroller.scrollTop = scroller.scrollHeight;
  const last = () =>
    scroller.querySelector('[aria-posinset="3500"] img[data-artwork]');
  await expect.poll(last).toBeInstanceOf(HTMLImageElement);
  expect(covers()).toBe(9);
  scroller
    .querySelector<HTMLButtonElement>(
      '[aria-posinset="3500"] button[aria-label^="Vote"]',
    )
    ?.click();
  expect(vote).toHaveBeenCalledWith('3499');
  scroller.style.height = `${QUEUE_ROW_HEIGHT * 10}px`;
  await expect.poll(covers).toBe(14);
  expect(last()).toBeInstanceOf(HTMLImageElement);
});
