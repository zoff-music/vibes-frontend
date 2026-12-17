import { createDataRouter, RouterProvider } from '@kasperrt/smolter/preact';
import { hydrate, render } from 'preact';
import { act } from 'preact/test-utils';
import { renderToString } from 'preact-render-to-string';
import { afterEach, expect, it, onTestFinished } from 'vitest';
import type { DesktopReleaseData } from '../utils/publishedRelease';
import { DesktopDownloads } from './DesktopDownloads';

const root = document.createElement('div');
const release = {
  version: '0.1.27',
  raycast: {
    bundle: 'https://assets.zoff.me/desktop/v0.1.27/Zoff-Raycast.rayext',
    project: 'https://assets.zoff.me/desktop/v0.1.27/Zoff-Raycast-Import.zip',
  },
};

afterEach(() => {
  render(null, root);
  root.remove();
});

function downloads(publication: DesktopReleaseData) {
  const router = createDataRouter([{ path: '/discovery/apps' }], {
    url: new URL('/discovery/apps', location.origin).href,
  });
  onTestFinished(() => router.dispose());
  return () => (
    <RouterProvider router={router}>
      <DesktopDownloads release={publication} system="mac" appleSilicon />
    </RouterProvider>
  );
}

it('keeps the published extension link and instructions during hydration', () => {
  const view = downloads(release);
  const documentCopy = new DOMParser().parseFromString(
    renderToString(view()),
    'text/html',
  );
  root.replaceChildren(...documentCopy.body.children);
  document.body.append(root);
  const link = root.querySelector(`a[href="${release.raycast.bundle}"]`);
  expect(link?.textContent).toContain('Download Zoff for Raycast');
  act(() => hydrate(view(), root));
  expect(root.querySelector('a[href$=".rayext"]')).toBe(link);
  expect(
    root.querySelector('a[href$="-Import.zip"]')?.getAttribute('href'),
  ).toBe(release.raycast.project);
  expect(root.querySelector('#mac-launchers')?.textContent).toContain(
    'Spotlight and Shortcuts',
  );
  expect(root.querySelectorAll('a[href$=".dmg"]')).toHaveLength(2);
});

it('keeps older desktop installers available without advertising a missing extension', () => {
  const view = downloads({ version: '0.1.26', raycast: null });
  act(() => render(view(), root));
  expect(root.querySelector('#mac-launchers')).toBeNull();
  expect(root.querySelector('a[href$=".rayext"]')).toBeNull();
  expect(root.querySelectorAll('a[href$=".dmg"]')).toHaveLength(2);
});

it('shows the extension after the client loader resolves the published feed', async () => {
  const view = downloads(Promise.resolve(release));
  act(() => render(view(), root));
  expect(root.querySelector('a[href$=".rayext"]')).toBeNull();
  await expect
    .poll(() => root.querySelector('a[href$=".rayext"]')?.getAttribute('href'))
    .toBe(release.raycast.bundle);
});
