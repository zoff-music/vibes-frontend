import {
  createDataRouter,
  Link,
  RouterProvider,
} from '@kasperrt/smolter/preact';
import { NavigationLinkContext } from '@vibes/ui/web';
import { render } from 'preact';
import { afterEach, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import '../../root/remote.css';
import { SiteHeader } from './SiteHeader';

type Smolter = typeof import('@kasperrt/smolter/preact');

// RouterProvider supplies navigation. Only a full document supplies root data.
vi.mock('@kasperrt/smolter/preact', async (importOriginal) => ({
  ...(await importOriginal<Smolter>()),
  useRootData: () => ({ profile: { name: 'Listener' } }),
  useRouteLoaderData: () => undefined,
}));

const root = document.createElement('div');

function showHeader(pathname: string) {
  const warm = vi.fn();
  const routes = [
    '/rooms/explore',
    '/discovery/apps',
    '/remotes/join',
    '/remotes/screen',
    '/remotes/join/settings/device',
    '/remotes/screen/settings/device',
  ].map((path) => ({ path, preload: async () => warm(path) }));
  const router = createDataRouter(
    [
      ...routes,
      {
        path: '/resources/profiles',
        clientLoader: async () => ({ profile: { name: 'Listener' } }),
      },
    ],
    { url: new URL(pathname, location.origin).href },
  );
  document.body.append(root);
  render(
    <RouterProvider router={router}>
      <NavigationLinkContext.Provider value={Link}>
        <SiteHeader />
      </NavigationLinkContext.Provider>
    </RouterProvider>,
    root,
  );
  return { router, warm };
}

afterEach(() => {
  render(null, root);
  root.remove();
});

it.each([
  ['/discovery/apps', 'Remote', '/remotes/join'],
  ['/remotes/screen', 'Rooms', '/rooms/explore'],
  ['/remotes/join', 'Apps', '/discovery/apps'],
])('preloads on intent from %s to %s', async (from, label, to) => {
  const { router, warm } = showHeader(from);
  const link = page.getByRole('link', { name: label, exact: true });
  await expect.element(link).toBeVisible();
  expect(warm).not.toHaveBeenCalledWith(to);
  await link.hover();
  await expect.poll(() => warm.mock.calls).toContainEqual([to]);
  expect(new URL(router.getSnapshot().url).pathname).toBe(from);
});

it.each(['/remotes/join', '/remotes/screen'])(
  'opens Platform settings and returns to %s',
  async (path) => {
    const { router } = showHeader(path);
    await page.getByRole('link', { name: 'Open settings' }).click();
    const dialog = page.getByRole('dialog');
    await expect.element(dialog).toBeVisible();
    expect(new URL(router.getSnapshot().url).pathname).toBe(
      `${path}/settings/device`,
    );
    for (const section of ['general', 'appearance', 'playback', 'agents']) {
      expect(
        dialog.element().querySelector(`#settings-section-${section}`),
      ).toBeTruthy();
    }
    await expect
      .element(
        dialog.getByRole('switch', { name: 'Keep playing while browsing' }),
      )
      .toBeInTheDocument();
    await expect
      .element(
        dialog.getByRole('switch', { name: 'Rejoin when you come back' }),
      )
      .toBeInTheDocument();
    await dialog.getByRole('button', { name: 'Close Settings' }).click();
    await expect.element(dialog).not.toBeInTheDocument();
    expect(new URL(router.getSnapshot().url).pathname).toBe(path);
  },
);
