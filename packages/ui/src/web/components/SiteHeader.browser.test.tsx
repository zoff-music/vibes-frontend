import '@vibes/tailwind/styles.css';
import { hydrate, render } from 'preact';
import renderToString from 'preact-render-to-string';
import { afterEach, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import {
  SiteBrand,
  SiteHeader,
  siteBrandLinkClassName,
  siteNavigationClassName,
} from './SiteHeader';

const root = document.createElement('div');

afterEach(() => {
  render(null, root);
  root.remove();
});

it('keeps admin links together below the brand and settings on phones', async () => {
  const header = (
    <SiteHeader
      brand={
        <a href="/" className={siteBrandLinkClassName}>
          <SiteBrand />
        </a>
      }
      navigation={['Overview', 'Rooms', 'Users', 'Logs', 'Reactions'].map(
        (label) => (
          <a
            key={label}
            href={`/admin/${label.toLowerCase()}`}
            className={siteNavigationClassName}
          >
            {label}
          </a>
        ),
      )}
      actions={
        <button type="button" className="size-10">
          Gear
        </button>
      }
    />
  );
  await page.viewport(320, 740);
  root.innerHTML = renderToString(header);
  document.body.append(root);
  const nav = root.querySelector('nav');
  const button = root.querySelector('button');
  if (!nav || !button) throw new Error('Missing header controls');
  hydrate(header, root);
  expect(root.querySelector('nav')).toBe(nav);
  await document.fonts.ready;
  for (const width of [320, 390, 640, 1440]) {
    await page.viewport(width, 740);
    const links = Array.from(nav.querySelectorAll('a'));
    expect(new Set(links.map((link) => link.offsetTop)).size).toBe(1);
    expect(nav.scrollWidth).toBeLessThanOrEqual(nav.clientWidth);
    expect(
      nav.getBoundingClientRect().top >= button.getBoundingClientRect().bottom,
    ).toBe(width < 640);
  }
});

it('fits product links and settings beside the brand on narrow phones', async () => {
  await page.viewport(320, 740);
  document.body.append(root);
  render(
    <SiteHeader
      brand={
        <a href="/" className={siteBrandLinkClassName}>
          <SiteBrand />
        </a>
      }
      navigation={
        <>
          {['Rooms', 'Apps', 'Remote'].map((label) => (
            <a
              key={label}
              href={`/${label.toLowerCase()}`}
              className={siteNavigationClassName}
            >
              {label}
            </a>
          ))}
          <button type="button" className="size-10">
            Gear
          </button>
        </>
      }
    />,
    root,
  );
  await document.fonts.ready;
  const nav = root.querySelector('nav');
  if (!nav) throw new Error('Missing navigation');
  expect(nav.clientHeight).toBe(40);
  expect(root.scrollWidth).toBe(root.clientWidth);
});
