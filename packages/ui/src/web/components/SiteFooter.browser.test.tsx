import '@vibes/tailwind/styles.css';
import { hydrate, render } from 'preact';
import renderToString from 'preact-render-to-string';
import { afterEach, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { SiteFooter } from './SiteFooter';

const root = document.createElement('div');

afterEach(() => {
  render(null, root);
  root.remove();
});

it('opens issue and status links without sharing the current room or leaving Zoff', async () => {
  const footer = <SiteFooter />;
  root.innerHTML = renderToString(footer);
  document.body.append(root);
  const report = page.getByRole('link', {
    name: 'Report an issue',
    exact: true,
  });
  const link = report.element();
  expect(link.getAttribute('href')).toBe(
    'https://github.com/zoff-music/vibes-frontend/issues/new?template=bug-report.yml',
  );
  expect(link.getAttribute('target')).toBe('_blank');
  expect(link.getAttribute('rel')).toContain('noreferrer');

  const status = page.getByRole('link', { name: 'Status', exact: true });
  const statusLink = status.element();
  expect(statusLink.getAttribute('href')).toBe('https://status.zoff.me/');
  expect(statusLink.getAttribute('target')).toBe('_blank');
  expect(statusLink.getAttribute('rel')).toContain('noreferrer');

  hydrate(footer, root);
  expect(status.element()).toBe(statusLink);
  expect(report.element()).toBe(link);
  for (const width of [320, 640, 1280]) {
    await page.viewport(width, 740);
    await expect.element(status).toBeVisible();
    await expect.element(report).toBeVisible();
    expect(root.scrollWidth).toBeLessThanOrEqual(root.clientWidth);
  }
});
