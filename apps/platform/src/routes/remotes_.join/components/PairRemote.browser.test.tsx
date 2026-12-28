import '../../../root/remote.css';
import { createDataRouter, RouterProvider } from '@kasperrt/smolter/preact';
import { render } from 'preact';
import { afterEach, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { activityAction } from '../../../constants/activities';
import { clientAction } from '../../resources.activities/clientAction';
import { shouldRevalidate } from '../shouldRevalidate';
import { PairRemote } from './PairRemote';

vi.mock('../hooks/useScanner', () => ({
  useScanner: () => ({ scanning: false }),
}));

const trackPageview = vi.hoisted(() => vi.fn());
vi.mock('@vibes/api', () => ({
  plausibleClient: { trackPageview },
}));

const root = document.createElement('div');

afterEach(() => {
  render(null, root);
  root.remove();
});

it('advances from the remote ID to the code and submits one complete pair', async () => {
  await page.viewport(375, 667);
  const submit = vi.fn();
  const path = '/remotes/join';
  const router = createDataRouter(
    [
      { path: activityAction, clientAction },
      {
        path,
        shouldRevalidate,
        clientAction: async ({ request }) => {
          const form = await request.formData();
          submit(form.get('remoteId'), form.get('pairingCode'));
          return {};
        },
      },
    ],
    { url: new URL(path, location.origin).href },
  );
  document.body.append(root);
  render(
    <RouterProvider router={router}>
      <PairRemote />
    </RouterProvider>,
    root,
  );
  await expect
    .poll(() => trackPageview.mock.calls)
    .toEqual([
      [{ path: '/remotes', surface: 'remote', app_platform: 'browser' }],
    ]);
  const id = page.getByLabelText('Remote ID');
  const code = page.getByLabelText('Pairing code');
  const pair = page.getByRole('button', { name: 'Pair remote' });
  await id.fill('player');
  await userEvent.keyboard('{Enter}');
  await expect.element(code).toHaveFocus();
  await expect.element(pair).toBeDisabled();
  expect(submit).not.toHaveBeenCalled();
  await code.fill('ab12');
  await expect.element(code).toHaveValue('AB12');
  await expect.element(pair).toBeEnabled();
  await userEvent.keyboard('{Enter}');
  await expect.poll(() => submit.mock.calls).toEqual([['player', 'AB12']]);
});
