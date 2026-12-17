import { createDataRouter, RouterProvider } from '@kasperrt/smolter/preact';
import { hydrate, render } from 'preact';
import { act } from 'preact/test-utils';
import { renderToString } from 'preact-render-to-string';
import { afterEach, expect, it, onTestFinished } from 'vitest';
import { page } from 'vitest/browser';
import '../../../index.css';
import { appStoreUrl, playStoreUrl } from '../../../seo/metadata';
import type { System } from '../utils/downloads';
import type { DesktopReleaseData } from '../utils/publishedRelease';
import { DownloadHero } from './DownloadHero';

const root = document.createElement('div');
const release = { version: '0.1.28', raycast: null };

afterEach(() => {
  render(null, root);
  root.remove();
});

function hero(
  system: System,
  publication: DesktopReleaseData,
  appleSilicon = true,
) {
  const router = createDataRouter([{ path: '/discovery/apps' }], {
    url: new URL('/discovery/apps', location.origin).href,
  });
  onTestFinished(() => router.dispose());
  document.body.append(root);
  return () => (
    <RouterProvider router={router}>
      <DownloadHero
        system={system}
        appleSilicon={appleSilicon}
        release={publication}
      />
    </RouterProvider>
  );
}

function appearance(control: Element) {
  const { backgroundColor, color, opacity } = getComputedStyle(control);
  return {
    bounds: control.getBoundingClientRect().toJSON(),
    label: control.textContent,
    icons: [...control.querySelectorAll('svg')].map((icon) =>
      icon.getBoundingClientRect().toJSON(),
    ),
    backgroundColor,
    color,
    opacity,
    platforms: root
      .querySelector('a[href$="#desktop-downloads"]')
      ?.getBoundingClientRect()
      .toJSON(),
    storeLinks: root.querySelector('nav')?.getBoundingClientRect().toJSON(),
    height: root.offsetHeight,
  };
}

it.each([
  ['mac', true, 1280, 'macOS', 'Zoff-macOS-Apple-Silicon.dmg'],
  ['mac', false, 320, 'macOS', 'Zoff-macOS-Intel.dmg'],
  ['windows', false, 352, 'Windows', 'Zoff-Windows-x64.exe'],
  ['linux', false, 1280, 'Linux', 'Zoff-Linux-x64.AppImage'],
] as const)(
  'keeps the %s action and store links in place while the feed loads (Apple Silicon %s, %ipx)',
  async (system, silicon, width, name, file) => {
    await page.viewport(width, 800);
    let publish = () => {};
    const feed = new Promise<typeof release>((resolve) => {
      publish = () => resolve(release);
    });
    const view = hero(system, feed, silicon);
    act(() => render(view(), root));
    await document.fonts.ready;
    const label = `Download for ${name}`;
    const pending = page.getByRole('button', { name: label }).element();
    expect(pending).toHaveProperty('disabled', true);
    expect(root.querySelector('a[href*="/desktop/"]')).toBeNull();
    const before = appearance(pending);

    publish();
    const link = page.getByRole('link', { name: label });
    await expect
      .element(link)
      .toHaveAttribute(
        'href',
        `https://assets.zoff.me/desktop/v${release.version}/${file}`,
      );
    expect(appearance(link.element())).toEqual(before);
    expect(root.textContent).toContain(`Version ${release.version}`);
  },
);

it.each([
  ['ios', appStoreUrl],
  ['android', playStoreUrl],
] as const)(
  'keeps the %s store link usable while the desktop feed is pending',
  (system, url) => {
    const view = hero(system, new Promise(() => {}));
    act(() => render(view(), root));
    expect(root.querySelector('a')?.href).toBe(url);
  },
);

it('keeps the server-rendered download link through hydration', () => {
  const view = hero('mac', release);
  const copy = new DOMParser().parseFromString(
    renderToString(view()),
    'text/html',
  );
  root.replaceChildren(...copy.body.children);
  const link = root.querySelector('a[href$="Apple-Silicon.dmg"]');
  expect(link).not.toBeNull();
  act(() => hydrate(view(), root));
  expect(root.querySelector('a[href$="Apple-Silicon.dmg"]')).toBe(link);
});

it('does not offer a broken installer when the feed is unavailable', async () => {
  const view = hero('mac', Promise.resolve(null));
  act(() => render(view(), root));
  await expect
    .element(page.getByText('Zoff for macOS is on its way'))
    .toBeVisible();
  expect(root.querySelector('a[href*="/desktop/"]')).toBeNull();
});
