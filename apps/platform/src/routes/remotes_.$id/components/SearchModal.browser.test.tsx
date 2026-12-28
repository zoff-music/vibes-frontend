import '../../../root/remote.css';
import {
  createDataRouter,
  RouterProvider,
  useFetcher,
} from '@kasperrt/smolter/preact';
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import type { ControllerActionData } from '../clientAction';
import { PlaylistItemSearchModal } from './SearchModal';

const root = document.createElement('div');

interface SearchProps {
  roomId: string;
}

function Search({ roomId }: SearchProps) {
  const fetcher = useFetcher<ControllerActionData>();
  return (
    <PlaylistItemSearchModal
      fetcher={fetcher}
      isOpen
      onClose={() => {}}
      providers={['youtube', 'soundcloud']}
      roomId={roomId}
      roomType="MUSIC"
    />
  );
}

afterEach(() => {
  render(null, root);
  root.remove();
});

it('only offers results for the current remote room, source and trimmed query', async () => {
  await page.viewport(320, 640);
  const submit = vi.fn();
  const path = '/remotes/check';
  const router = createDataRouter(
    [
      {
        path,
        clientAction: async ({ request }) => {
          const form = await request.formData();
          submit(form.get('intent'), form.get('provider'), form.get('query'));
          return {
            intent: 'search',
            roomId: 'first',
            search: {
              provider: 'youtube',
              query: 'jazz',
              results: [
                {
                  id: 'one',
                  title: 'Evening music',
                  source: 'youtube',
                  thumbnailUrl: 'data:,',
                },
              ],
            },
          } satisfies ControllerActionData;
        },
      },
    ],
    { url: new URL(path, location.origin).href },
  );
  const open = (roomId: string) =>
    act(() =>
      render(
        <RouterProvider router={router}>
          <Search roomId={roomId} />
        </RouterProvider>,
        root,
      ),
    );
  document.body.append(root);
  await open('first');
  const field = page.getByRole('searchbox', { name: 'Search YouTube' });
  const search = page.getByRole('button', { name: 'Search', exact: true });
  await field.fill(' ab ');
  await expect.element(search).toBeDisabled();
  await userEvent.keyboard('{Enter}');
  expect(submit).not.toHaveBeenCalled();
  await field.fill(' jazz ');
  await userEvent.keyboard('{Enter}');
  const add = page.getByRole('button', { name: 'Add Evening music' });
  await expect.element(add).toBeVisible();
  expect(submit).toHaveBeenCalledExactlyOnceWith('search', 'youtube', ' jazz ');
  await page.getByRole('button', { name: 'SoundCloud' }).click();
  await expect.element(add).not.toBeInTheDocument();
  await page.getByRole('button', { name: 'YouTube' }).click();
  await expect.element(add).toBeVisible();
  await page.getByRole('button', { name: 'Clear search' }).click();
  await expect.element(field).toHaveFocus();
  await expect.element(add).not.toBeInTheDocument();
  await field.fill('jazz');
  await expect.element(add).toBeVisible();
  await open('second');
  await expect.element(add).not.toBeInTheDocument();
});
