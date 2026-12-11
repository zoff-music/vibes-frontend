import type { PlaylistItem } from '@vibes/models';
import { classNames } from '@vibes/shared';
import type {} from '@vitest/browser-playwright';
import '@vibes/tailwind/styles.css';
import { domMax, LazyMotion, m as motion } from 'framer-motion';
import { hydrate, render } from 'preact';
import renderToString from 'preact-render-to-string';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cdp, page, userEvent } from 'vitest/browser';
import { ProviderAttributionMark } from '../ProviderAttributionMark';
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
      // Offscreen rows retain their native ordered-list positions without
      // rewriting thousands of explicit attributes on each vote.
      expect(root.querySelectorAll('[aria-posinset]').length).toBeLessThan(96);
      expect(row?.getAttribute('aria-posinset')).toBe(
        String(queue.findIndex((item) => item.id === id) + 1),
      );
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

it('retains visible exits and cancels an exit if the song returns', async () => {
  await page.viewport(1280, 800);
  const queue = items.slice(0, 100);
  const show = (songs: PlaylistItem[]) =>
    render(
      <LazyMotion features={domMax}>
        <QueueList playlistItems={songs} />
      </LazyMotion>,
      root,
    );
  const row = (id: string) =>
    root.querySelector<HTMLElement>(`[data-queue-row="${id}"]`);
  show(queue);
  const first = row('0');
  expect(first).not.toBeNull();
  expect(row('99')).not.toBeNull();

  show(queue.slice(2, -1));
  expect(row('0')).toBe(first);
  expect(row('0')?.inert).toBe(true);
  expect(row('1')?.inert).toBe(true);
  expect(row('99')).toBeNull();
  await new Promise<void>((done) => requestAnimationFrame(() => done()));

  show([queue[0], ...queue.slice(2, -1)]);
  await expect.poll(() => row('1')).toBeNull();
  expect(row('0')).toBe(first);
  expect(row('0')?.inert).toBe(false);
  await expect.poll(() => first && getComputedStyle(first).opacity).toBe('1');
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
  expect(attribution.textContent).toBe('YouTube');
  expect(attribution.querySelector('svg')).toBeNull();
  expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(320);
});

it('renders compact SoundCloud text attribution in queue rows', async () => {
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
  expect(attribution.textContent).toBe('SoundCloud');
  expect(attribution.querySelector('svg')).toBeNull();
  expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(320);
});

it('keeps compliant clear space on icon-variant provider marks', async () => {
  await page.viewport(320, 740);
  render(
    <div>
      <ProviderAttributionMark
        provider="youtube"
        title="Track 0"
        href="https://www.youtube.com/watch?v=test"
      />
      <ProviderAttributionMark
        provider="soundcloud"
        title="Track 1"
        href="https://soundcloud.com/example/track"
      />
    </div>,
    root,
  );
  const yt = root.querySelector<HTMLElement>(
    '[data-provider-clearspace="youtube"]',
  );
  const sc = root.querySelector<HTMLElement>(
    '[data-provider-clearspace="soundcloud"]',
  );
  expect(yt).not.toBeNull();
  expect(sc).not.toBeNull();
  if (!yt || !sc) return;
  expect(getComputedStyle(yt).padding).toBe('12px');
  const ytRect = yt.querySelector('svg')?.getBoundingClientRect();
  expect(ytRect?.height).toBe(24);
  expect(ytRect?.width).toBeGreaterThanOrEqual(34);
  expect(getComputedStyle(sc).padding).toBe('12px');
  const scRect = sc.querySelector('svg')?.getBoundingClientRect();
  expect(scRect?.width).toBeGreaterThanOrEqual(44);
});

it.each(['theme-light', 'theme-dark'])(
  'keeps full-width separators and the first row inside its scrollport in %s',
  async (theme) => {
    await page.viewport(1280, 800);
    root.className = classNames(theme, 'h-64 w-96 overflow-y-auto');
    render(
      <LazyMotion features={domMax}>
        <QueueList
          playlistItems={items.slice(0, 12)}
          onVote={vi.fn()}
          isAdmin
          onRemove={vi.fn()}
        />
      </LazyMotion>,
      root,
    );
    const row = root.querySelector('article');
    const next = root.querySelectorAll('article')[1];
    expect(row).not.toBeNull();
    expect(next).toBeDefined();
    if (!row || !next) return;
    const color = getComputedStyle(next).borderBottomColor;
    expect(getComputedStyle(next).borderBottomWidth).toBe('1px');
    expect(color).not.toBe('rgba(0, 0, 0, 0)');
    expect(getComputedStyle(next).borderTopColor).toBe('rgba(0, 0, 0, 0)');
    const bounds = root.getBoundingClientRect();
    const rowBounds = row.getBoundingClientRect();
    expect(rowBounds.top - bounds.top).toBeGreaterThanOrEqual(4);
    expect(rowBounds.left - bounds.left).toBeGreaterThanOrEqual(4);
    expect(
      bounds.left + root.clientWidth - rowBounds.right,
    ).toBeGreaterThanOrEqual(4);
    expect(rowBounds.width).toBe(next.getBoundingClientRect().width);
    const vote = page.getByRole('button', { name: /^Vote for Track 0 by/ });
    await vote.hover();
    await expect.poll(() => getComputedStyle(row).borderTopColor).toBe(color);
    root.tabIndex = -1;
    root.focus();
    await userEvent.tab();
    expect(document.activeElement).toBe(vote.element());
    expect(getComputedStyle(vote.element()).outlineOffset).toBe('-2px');
    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(1280);
  },
);

it('reaches the last song and only shifts affected rows after a deep vote', async () => {
  await page.viewport(1280, 800);
  root.className = 'w-96';
  let queue = items.slice(0, 500).map((item, index) => ({
    ...item,
    title:
      index % 3 === 0
        ? 'A longer song title that wraps onto another line'
        : item.title,
  }));
  const onVote = (id: string) => {
    const voted = queue.find((item) => item.id === id);
    if (!voted) throw new Error('Missing voted song');
    queue = [voted, ...queue.filter((item) => item.id !== id)];
    render(view(), root);
  };
  const view = () => (
    <LazyMotion features={domMax}>
      <motion.div layoutScroll className="h-150 overflow-y-auto">
        <QueueList playlistItems={queue} onVote={onVote} />
      </motion.div>
    </LazyMotion>
  );
  render(view(), root);
  const scroller = root.firstElementChild;
  if (!(scroller instanceof HTMLElement)) throw new Error('Missing scrollport');
  const row = (id: number) => {
    const element = root.querySelector<HTMLElement>(`[data-queue-row="${id}"]`);
    if (!element) throw new Error(`Missing row ${id}`);
    return element;
  };
  scroller.scrollTo({ top: scroller.scrollHeight, behavior: 'smooth' });
  await expect
    .poll(() => row(499).querySelector('button'), { timeout: 6000 })
    .not.toBeNull();
  await expect
    .poll(
      () => scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight,
    )
    .toBeLessThanOrEqual(1);
  expect(row(499).getBoundingClientRect().bottom).toBeLessThanOrEqual(
    scroller.getBoundingClientRect().bottom,
  );

  row(432).scrollIntoView({ block: 'center' });
  await expect.poll(() => row(432).querySelector('button')).not.toBeNull();
  const moving = row(431);
  const stationary = row(433);
  const before = moving.getBoundingClientRect().top;
  const after = stationary.getBoundingClientRect().top;
  const scrollTop = scroller.scrollTop;
  const vote = row(432).querySelector('button');
  if (!vote) throw new Error('Missing vote control');
  await page.elementLocator(vote).click();

  // The preceding song crosses the old twelve-song boundary. Check its
  // identity and both trajectories during the animation, not just final order.
  for (let i = 0; i < 30; i++) {
    await new Promise<void>((done) => requestAnimationFrame(() => done()));
    expect(row(431)).toBe(moving);
    expect(document.activeElement).toBe(vote);
    expect(root.querySelectorAll('[data-queue-row]')).toHaveLength(500);
    expect(scroller.scrollTop).toBe(scrollTop);
    expect(stationary.getBoundingClientRect().top).toBeCloseTo(after, 0);
    expect(moving.getBoundingClientRect().top).toBeGreaterThanOrEqual(
      before - 1,
    );
    expect(moving.getBoundingClientRect().top).toBeLessThanOrEqual(
      before + moving.offsetHeight + 1,
    );
  }
  await expect
    .poll(() => moving.getBoundingClientRect().top)
    .toBeCloseTo(before + moving.offsetHeight, 0);
});
