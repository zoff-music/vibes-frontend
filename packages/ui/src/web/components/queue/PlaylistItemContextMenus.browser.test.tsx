import type { PlaylistItem } from '@vibes/models';
import '@vibes/tailwind/styles.css';
import { hydrate, render } from 'preact';
import { renderToString } from 'preact-render-to-string';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { ProviderAttributionMark } from '../ProviderAttributionMark';
import { PlaylistItemContextMenus } from './PlaylistItemContextMenus';
import { QueueItem } from './QueueItem';
import { PlaylistItemSearchResult } from './SearchResult';

const item: PlaylistItem = {
  id: 'one',
  title: 'Track one',
  publisher: 'Artist',
  duration: 90,
  sourceType: 'youtube',
  sourceId: 'track',
  thumbnailUrl: 'data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=',
  voteCount: 0,
  addedAt: '2026-01-01T00:00:00Z',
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

it('hydrates the queue, votes once for the right-clicked row, and dismisses a stale menu', async () => {
  const vote = vi.fn();
  const queue = (includeSecond: boolean) => (
    <PlaylistItemContextMenus action="vote" label="Vote for song">
      <QueueItem key="one" playlistItem={item} position={1} onVote={vote} />
      {includeSecond && (
        <QueueItem
          key="two"
          playlistItem={{ ...item, id: 'two', title: 'Track two' }}
          position={2}
          onVote={vote}
        />
      )}
    </PlaylistItemContextMenus>
  );
  root.innerHTML = renderToString(queue(true));
  const row = page.getByRole('button', { name: /^Vote for Track two/ });
  const serverButton = row.element();
  hydrate(queue(true), root);
  expect(row.element()).toBe(serverButton);
  await row.click({ button: 'right' });
  expect(vote).not.toHaveBeenCalled();
  await page.getByRole('menuitem', { name: 'Vote for song' }).click();
  expect(vote).toHaveBeenCalledExactlyOnceWith('two');
  await row.click({ button: 'right' });
  await expect.element(page.getByRole('menu')).toBeVisible();
  render(queue(false), root);
  await expect.element(page.getByRole('menu')).not.toBeInTheDocument();
});

it('uses the search result’s provider link and add button from the keyboard', async () => {
  const add = vi.fn();
  render(
    <PlaylistItemContextMenus action="add" label="Add song">
      <PlaylistItemSearchResult
        title={item.title}
        publisher="Artist"
        thumbnailUrl={item.thumbnailUrl}
        onSelect={add}
        attribution={
          <ProviderAttributionMark
            title={item.title}
            provider="soundcloud"
            href="https://soundcloud.com/artist/track"
          />
        }
      />
    </PlaylistItemContextMenus>,
    root,
  );
  const trigger = page.getByRole('button', { name: 'Add Track one by Artist' });
  const link = page.getByRole('link', { name: 'Open Track one on SoundCloud' });
  const follow = vi.fn((event: Event) => event.preventDefault());
  link.element().addEventListener('click', follow);
  (trigger.element() as HTMLButtonElement).focus();
  await userEvent.keyboard('{Shift>}{F10}{/Shift}');
  await expect
    .element(page.getByRole('menuitem', { name: 'Add song' }))
    .toHaveFocus();
  await userEvent.keyboard('{ArrowDown}{Enter}');
  expect(follow).toHaveBeenCalledTimes(1);
  expect(add).not.toHaveBeenCalled();
  await trigger.click({ button: 'right' });
  await userEvent.keyboard('{Escape}');
  await expect.element(trigger).toHaveFocus();
  await trigger.click({ button: 'right' });
  await page.getByRole('menuitem', { name: 'Add song' }).click();
  expect(add).toHaveBeenCalledTimes(1);
  await trigger.click();
  expect(add).toHaveBeenCalledTimes(2);
});
