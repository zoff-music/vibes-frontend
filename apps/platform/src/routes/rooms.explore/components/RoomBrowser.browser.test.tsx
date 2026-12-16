import { createDataRouter, RouterProvider } from '@kasperrt/smolter/preact';
import type { PublicRoomResultV3 } from '@vibes/models';
import { render } from 'preact';
import { afterEach, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import '../../../index.css';
import { readRoomBrowserSearch } from '../utils/search';
import { RoomBrowser } from './RoomBrowser';

const root = document.createElement('div');
const emptyPage = { rooms: [], total: 0, count: 0, from: 0, to: 0 };

function openBrowser(path = '/rooms/explore') {
  const url = new URL(path, location.origin).href;
  const search = readRoomBrowserSearch(new Request(url));
  let settle: (result: PublicRoomResultV3 | null) => void = () => {};
  const firstPage = new Promise<PublicRoomResultV3 | null>((resolve) => {
    settle = resolve;
  });
  const router = createDataRouter([{ path: '/rooms/explore' }], { url });
  document.body.append(root);
  render(
    <RouterProvider router={router}>
      <RoomBrowser result={null} search={search} firstPage={firstPage} />
    </RouterProvider>,
    root,
  );
  return settle;
}

afterEach(() => {
  render(null, root);
  root.remove();
});

it.each([
  ['music', 'Explore public music rooms', '/rooms/create'],
  ['watch', 'Explore public YouTube watch rooms', '/rooms/create?type=watch'],
])(
  'offers the correct setup when no %s rooms are available',
  async (type, name, target) => {
    const settle = openBrowser(`/rooms/explore?type=${type}`);
    const heading = page.getByRole('heading', { name, level: 1 });
    const link = page.getByRole('link', { name: 'start your own room' });
    await expect.element(heading).toBeVisible();
    settle(emptyPage);
    await expect
      .element(page.getByRole('region', { name: 'Public room results' }))
      .toHaveAttribute('aria-busy', 'false');
    expect(link.element()).toHaveProperty(
      'href',
      new URL(target, location.origin).href,
    );
    await page.getByRole('tab', { name: 'Recent' }).click();
    await expect.element(link).not.toBeInTheDocument();
    await page.getByRole('tab', { name: 'Discover' }).click();
    await expect.element(heading).toBeVisible();
    await expect.element(link).toBeVisible();
  },
);

it('keeps search usable and focused while the first list arrives', async () => {
  const settle = openBrowser();
  const results = page.getByRole('region', { name: 'Public room results' });
  const input = page.getByRole('searchbox');
  await expect.element(results).toHaveAttribute('aria-busy', 'true');
  await input.fill('night');
  const focused = input.element();
  const top = focused.getBoundingClientRect().top;
  settle(emptyPage);
  await expect.element(results).toHaveAttribute('aria-busy', 'false');
  expect(document.activeElement).toBe(focused);
  expect(focused.getBoundingClientRect().top).toBe(top);
  await expect.element(input).toHaveValue('night');
  await expect
    .element(page.getByRole('heading', { name: 'No public rooms yet.' }))
    .toBeVisible();
});

it('keeps saved rooms available and offers retry after a failed public page', async () => {
  const settle = openBrowser();
  const favourites = page.getByRole('tab', { name: 'Favourites' });
  await favourites.click();
  settle(null);
  await expect.element(favourites).toHaveAttribute('aria-selected', 'true');
  await page.getByRole('tab', { name: 'Discover' }).click();
  await expect
    .element(page.getByRole('button', { name: 'Try again' }))
    .toBeVisible();
});

it('reserves the previous list height on Back until fresh results settle', async () => {
  const first = openBrowser();
  const results = page.getByRole('region', { name: 'Public room results' });
  first(emptyPage);
  await expect.element(results).toHaveAttribute('aria-busy', 'false');
  const height = results.element().getBoundingClientRect().height;
  // Let the browser deliver the list's border box to ResizeObserver.
  await new Promise<void>((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
  });
  render(null, root);
  const second = openBrowser();
  await expect.element(results).toHaveAttribute('aria-busy', 'true');
  expect(results.element().getBoundingClientRect().height).toBe(height);
  second(null);
  await expect.element(results).toHaveAttribute('aria-busy', 'false');
  expect(results.element().getAttribute('style') || '').not.toContain('height');
});
