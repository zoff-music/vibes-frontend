import { RouterApplication } from '@kasperrt/smolter/preact';
import { ScrollRestoration } from '@kasperrt/smolter/preact/document';
import { createNestedRouter } from '@kasperrt/smolter/preact/nested';
import { hydrate, render } from 'preact';
import { renderToString } from 'preact-render-to-string';
import { assert, expect, it, vi } from 'vitest';
import '../../index.css';
import Guide from './route';

vi.mock('@kasperrt/smolter/preact', async (original) => ({
  ...(await original<typeof import('@kasperrt/smolter/preact')>()),
  useLoaderData: () => ({ system: 'mac', version: '1.0.0' }),
}));

function Root() {
  return (
    <>
      <Guide />
      <ScrollRestoration />
    </>
  );
}

it('scrolls to each platform on the apps page without restoring the previous position', async (context) => {
  const url = location.href;
  const state = history.state;
  const path = '/discovery/apps';
  history.replaceState(null, '', path);
  const router = createNestedRouter([{ id: 'apps', path }], { browser: true });
  const root = document.createElement('div');
  document.body.append(root);
  context.onTestFinished(() => {
    render(null, root);
    router.dispose();
    root.remove();
    history.replaceState(state, '', url);
  });
  const app = (
    <RouterApplication
      router={router}
      routes={[]}
      root={null}
      rootModule={{ default: Root, Layout: ({ children }) => <>{children}</> }}
    />
  );
  root.innerHTML = renderToString(app);
  hydrate(app, root);
  await vi.waitFor(() => expect(router.getSnapshot().loaded).toBe(true));
  const links = root.querySelectorAll<HTMLAnchorElement>('header a[href*="#"]');
  expect(Array.from(links, (link) => link.hash)).toEqual([
    '#desktop-downloads',
    '#desktop-downloads',
    '#mobile-apps',
    '#tv-and-cast',
    '#remote',
  ]);
  for (const link of links) {
    window.scrollTo({ top: 0, behavior: 'instant' });
    const section = document.getElementById(link.hash.slice(1));
    assert(section);
    const margin = Number.parseFloat(getComputedStyle(section).scrollMarginTop);
    link.click();
    // Let scroll restoration run after the browser's initial fragment jump.
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
    );
    await vi.waitFor(() => {
      expect(location.hash).toBe(link.hash);
      expect(
        Math.abs(section.getBoundingClientRect().top - margin),
      ).toBeLessThan(1);
    });
  }
});
