import type { PlaylistItem } from '@vibes/models';
import type {} from '@vitest/browser-playwright';
import '@vibes/tailwind/styles.css';
import { domMax, LazyMotion } from 'framer-motion';
import { hydrate, render } from 'preact';
import renderToString from 'preact-render-to-string';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cdp, page } from 'vitest/browser';
import { QueueItem } from './QueueItem';
import { QueueList } from './QueueList';

declare global {
  interface Window {
    find(text: string): boolean;
  }
}

const items: PlaylistItem[] = Array.from({ length: 3500 }, (_, index) => ({
  id: String(index),
  title: index === 496 ? 'LO QUIERO YA!' : `Track ${index}`,
  publisher: `Artist ${index}`,
  duration: 180,
  sourceType: 'youtube',
  sourceId: 'test',
  thumbnailUrl: 'data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=',
  addedAt: '2026-01-01T00:00:00Z',
  voteCount: 0,
}));

let root: HTMLDivElement;

beforeEach(async () => {
  await cdp().send('Emulation.setCPUThrottlingRate', { rate: 4 });
  root = document.createElement('div');
  root.className = 'lg:h-150 lg:overflow-y-auto';
  document.body.append(root);
});

afterEach(async () => {
  render(null, root);
  root.remove();
  window.getSelection()?.removeAllRanges();
  await cdp().send('Emulation.setCPUThrottlingRate', { rate: 1 });
  await cdp().send('Emulation.setTouchEmulationEnabled', { enabled: false });
});

describe.each([1280, 390])('queue at %ipx with 3,500 songs', (width) => {
  it('preserves hydration and find selections while windowing controls and handling votes', async () => {
    await page.viewport(width, 800);
    let queue = items.slice(0, 12);
    const onVote = vi.fn((id: string) => {
      const voted = queue.find((item) => item.id === id);
      if (!voted) return;
      queue = [
        { ...voted, voteCount: (voted.voteCount ?? 0) + 1 },
        ...queue.filter((item) => item.id !== id),
      ];
      render(view(), root);
    });
    const view = () => (
      <LazyMotion features={domMax}>
        <QueueList playlistItems={queue} onVote={onVote} />
      </LazyMotion>
    );

    const serverDocument = new DOMParser().parseFromString(
      renderToString(view()),
      'text/html',
    );
    root.replaceChildren(...serverDocument.body.childNodes);
    const serverTitle = root.querySelector('h3');
    hydrate(view(), root);
    expect(root.querySelector('h3')).toBe(serverTitle);
    expect(root.querySelectorAll('h3')).toHaveLength(12);

    queue = items;
    render(view(), root);
    await expect.poll(() => root.querySelectorAll('h3').length).toBe(3500);
    await expect
      .poll(() => root.querySelectorAll('button').length)
      .toBeGreaterThan(0);
    expect(root.querySelectorAll('button').length).toBeLessThan(72);
    expect(root.querySelectorAll('img').length).toBeLessThan(72);

    for (const [query, id] of [
      ['LO QUIERO YA!', '496'],
      ['Artist 3499', '3499'],
      ['Track 0', '0'],
    ]) {
      window.getSelection()?.removeAllRanges();
      window.scrollTo(0, 0);
      root.scrollTop = 0;
      // Headless Chromium exposes native matching, but its script-level find
      // does not reveal the selection as the browser toolbar does.
      expect(window.find(query)).toBe(true);
      const selectedNode = window.getSelection()?.anchorNode;
      selectedNode?.parentElement?.scrollIntoView({ block: 'center' });
      const rowSelector = `[data-queue-row="${id}"]`;
      await expect
        .poll(() => root.querySelector(`${rowSelector} button`))
        .not.toBeNull();
      expect(window.getSelection()?.anchorNode).toBe(selectedNode);
      expect(window.getSelection()?.toString().toLowerCase()).toBe(
        query.toLowerCase(),
      );
      const row = root.querySelector<HTMLElement>(rowSelector);
      expect(row).not.toBeNull();
      const bounds = row?.getBoundingClientRect();
      expect(bounds?.top).toBeLessThan(800);
      expect(bounds?.bottom).toBeGreaterThan(0);
      const vote = page.getByRole('button', {
        name: new RegExp(
          `^Vote for ${queue.find((item) => item.id === id)?.title} by`,
        ),
      });
      await vote.click();
      expect(onVote).toHaveBeenLastCalledWith(id);
      await expect
        .poll(() =>
          root
            .querySelector('[data-queue-row]')
            ?.getAttribute('data-queue-row'),
        )
        .toBe(id);
      expect(root.querySelectorAll('button').length).toBeLessThan(96);
      expect(root.querySelectorAll('img').length).toBeLessThan(96);
    }
  });
});

it('votes from the row while keeping provider and removal actions separate at 320px', async () => {
  await page.viewport(320, 740);
  const onVote = vi.fn();
  const onRemove = vi.fn();
  render(
    <QueueItem
      playlistItem={items[0]}
      position={1}
      onVote={onVote}
      onRemove={onRemove}
      isAdmin
    />,
    root,
  );
  const vote = page.getByRole('button', { name: /^Vote for Track 0 by/ });
  await vote.click();
  expect(onVote).toHaveBeenCalledExactlyOnceWith('0');
  const link = root.querySelector('a');
  expect(link?.href).toBe('https://www.youtube.com/watch?v=test');
  link?.addEventListener('click', (event) => event.preventDefault());
  await page.getByRole('link', { name: 'Open Track 0 on YouTube' }).click();
  expect(onVote).toHaveBeenCalledTimes(1);
  await page.getByRole('button', { name: 'Remove Track 0 from queue' }).click();
  expect(onRemove).toHaveBeenCalledExactlyOnceWith('0');
  expect(onVote).toHaveBeenCalledTimes(1);
  const attribution = root.querySelector<HTMLElement>(
    '[data-provider-clearspace]',
  );
  expect(attribution).not.toBeNull();
  if (!attribution) return;
  expect(getComputedStyle(attribution).padding).toBe('12px');
  const markRect = attribution.querySelector('svg')?.getBoundingClientRect();
  expect(markRect?.height).toBe(24);
  expect(markRect?.width).toBeGreaterThanOrEqual(34);
  expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(320);
});

it('renders compliant SoundCloud attribution with aligned clear space', async () => {
  await page.viewport(320, 740);
  render(
    <QueueItem
      playlistItem={{
        ...items[0],
        sourceType: 'soundcloud',
        providerUrl: 'https://soundcloud.com/example/track',
      }}
      position={1}
    />,
    root,
  );
  const link = root.querySelector('a');
  expect(link?.href).toBe('https://soundcloud.com/example/track');
  const attribution = root.querySelector<HTMLElement>(
    '[data-provider-clearspace="soundcloud"]',
  );
  expect(attribution).not.toBeNull();
  if (!attribution) return;
  expect(getComputedStyle(attribution).padding).toBe('12px');
  const markRect = attribution.querySelector('svg')?.getBoundingClientRect();
  expect(markRect?.width).toBeGreaterThanOrEqual(44);
  expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(320);
});

it.each([false, true])(
  'keeps removal reachable with touch=%s and orders delete before vote',
  async (touch) => {
    await page.viewport(728, 800);
    await cdp().send('Emulation.setTouchEmulationEnabled', { enabled: touch });
    expect(
      window.matchMedia('(hover: hover) and (pointer: fine)').matches,
    ).toBe(!touch);
    const onVote = vi.fn();
    render(
      <>
        <button type="button">Outside queue</button>
        <QueueItem
          playlistItem={items[0]}
          position={1}
          onVote={onVote}
          onRemove={vi.fn()}
          isAdmin
        />
      </>,
      root,
    );
    // Target the test iframe's elements instead of CDP viewport coordinates,
    // which can leave the pointer over the row on a different runner layout.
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
    expect(remove.getBoundingClientRect().right).toBeLessThanOrEqual(
      voteBounds.left,
    );
    expect(voteBounds.right).toBeLessThanOrEqual(
      attribution.getBoundingClientRect().left,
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
  },
);
