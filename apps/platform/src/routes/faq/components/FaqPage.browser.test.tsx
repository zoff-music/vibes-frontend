import { createDataRouter, RouterProvider } from '@kasperrt/smolter/preact';
import { render } from 'preact';
import { afterEach, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import '../../../index.css';
import { FaqPage } from './FaqPage';

const root = document.createElement('div');

afterEach(() => {
  render(null, root);
  root.remove();
});

it('opens the browser fragment when the initial server URL has no hash', async () => {
  const url = new URL('/faq', location.origin).href;
  const initialUrl = location.href;
  const router = createDataRouter([{ path: '/faq' }], { url });
  history.replaceState(history.state, '', '#public-unlisted');
  document.body.append(root);
  render(
    <RouterProvider router={router}>
      <FaqPage />
    </RouterProvider>,
    root,
  );
  await expect
    .element(document.getElementById('public-unlisted'))
    .toHaveAttribute('open');
  history.replaceState(history.state, '', initialUrl);
});

it.each(['public-unlisted', 'vote-to-skip'])(
  'opens only the linked answer at #%s',
  async (id) => {
    const url = new URL(`/faq#${id}`, location.origin).href;
    const router = createDataRouter([{ path: '/faq' }], { url });
    document.body.append(root);
    render(
      <RouterProvider router={router}>
        <FaqPage />
      </RouterProvider>,
      root,
    );
    const answer = document.getElementById(id);
    await expect.element(answer).toHaveAttribute('open');
    expect(root.querySelectorAll('details[open]')).toHaveLength(1);
    const summary = answer?.querySelector('summary');
    expect(summary).toBeInstanceOf(HTMLElement);
    summary?.click();
    await expect.element(answer).not.toHaveAttribute('open');
    await page.getByRole('searchbox').fill('remote');
    expect(root.querySelectorAll('details[open]').length).toBeGreaterThan(0);
  },
);
