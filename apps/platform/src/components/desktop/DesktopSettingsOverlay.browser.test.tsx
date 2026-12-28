import { createDataRouter, RouterProvider } from '@kasperrt/smolter/preact';
import type { RoomV2 } from '@vibes/models';
import { type ComponentChildren, render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { useDesktopUiStore } from '../../stores/desktopUiStore';
import { DesktopSettingsOverlay } from './DesktopSettingsOverlay';

interface SettingsProps {
  children: ComponentChildren;
  tab: string;
}

interface RoomSettingsProps {
  room: RoomV2;
}

vi.mock('./DesktopSettings', () => ({
  DesktopSettings: ({ children, tab }: SettingsProps) => (
    <section aria-label="Settings">
      <h2>Settings</h2>
      {tab === 'room' && children}
    </section>
  ),
}));

vi.mock('./PreferencesRoomSettings', () => ({
  PreferencesRoomSettings: ({ room }: RoomSettingsProps) => <p>{room.name}</p>,
}));

const root = document.createElement('div');

afterEach(() => {
  render(null, root);
  root.remove();
  useDesktopUiStore.getState().closeSettings();
  useDesktopUiStore.getState().setFloatingRoom(null);
});

it('loads room settings on demand, waits for retry after failure and follows the playing room', async () => {
  const seen: string[] = [];
  const router = createDataRouter(
    [
      { path: '/library' },
      {
        path: '/preferences',
        clientLoader: async ({ request }) => {
          const params = new URL(request.url).searchParams;
          const id = params.get('room');
          if (!id || params.get('tab') !== 'room')
            throw new Error('Expected a room settings request');
          seen.push(id);
          if (seen.length === 1) return { room: null, providers: [] };
          return {
            room: { id, name: `Settings for ${id}`, roomType: 'MUSIC' },
            providers: [],
          };
        },
      },
    ],
    { url: new URL('/library', location.origin).href },
  );
  const ui = useDesktopUiStore.getState();
  ui.setFloatingRoom({ id: 'café & jazz', name: 'Café & Jazz' });
  document.body.append(root);
  await act(() =>
    render(
      <RouterProvider router={router}>
        <DesktopSettingsOverlay />
      </RouterProvider>,
      root,
    ),
  );
  expect(root.children.length).toBe(0);
  await act(() => ui.openSettings('general'));
  await expect
    .element(page.getByRole('region', { name: 'Settings' }))
    .toBeVisible();
  expect(seen).toEqual([]);
  await act(() => ui.openSettings('room'));
  await expect
    .element(
      page
        .getByRole('alert')
        .getByText('Could not load settings for Café & Jazz.'),
    )
    .toBeVisible();
  await act(() => ui.setFloatingRoom({ id: 'café & jazz', name: 'Jazz' }));
  await expect
    .element(
      page.getByRole('alert').getByText('Could not load settings for Jazz.'),
    )
    .toBeVisible();
  expect(seen).toEqual(['café & jazz']);
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect
    .element(page.getByText('Settings for café & jazz'))
    .toBeVisible();
  await act(() => ui.setFloatingRoom({ id: 'rock', name: 'Rock' }));
  await expect.element(page.getByText('Settings for rock')).toBeVisible();
  await act(() => ui.closeSettings());
  await act(() => ui.setFloatingRoom({ id: 'pop', name: 'Pop' }));
  expect(seen).toEqual(['café & jazz', 'café & jazz', 'rock']);
  expect(root.children.length).toBe(0);
});
