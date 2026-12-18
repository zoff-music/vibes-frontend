import '@vibes/tailwind/styles.css';
import { useChatPreferenceStore } from '@vibes/shared/chatPreferenceStore';
import { useThemeStore } from '@vibes/shared/themeStore';
import { hydrate, render } from 'preact';
import { act } from 'preact/test-utils';
import { renderToString } from 'preact-render-to-string';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { useDeviceDefaultsRestore } from './DeviceAppearance';
import { WebSettingsDialog } from './WebSettingsDialog';

const fetcher = vi.hoisted(() => ({
  load: vi.fn(),
  submit: vi.fn(),
  state: 'idle',
  data: null as { profile?: { name: string }; error?: string } | null,
}));

vi.mock('@kasperrt/smolter/preact', () => ({ useFetcher: () => fetcher }));

let root: HTMLDivElement;
const close = vi.fn();

beforeEach(() => {
  root = document.createElement('div');
  document.body.append(root);
  vi.clearAllMocks();
  fetcher.state = 'idle';
  fetcher.data = null;
});

afterEach(() => {
  render(null, root);
  root.remove();
  useThemeStore.getState().setTheme('auto');
  useChatPreferenceStore.getState().setEnabled(true);
});

function RemoteSettings() {
  const defaults = useDeviceDefaultsRestore();
  return (
    <WebSettingsDialog
      profilePath="/remotes/resources/profile"
      initialProfile={{ name: 'Listener' }}
      defaults={defaults}
      onClose={close}
    />
  );
}

it('hydrates the device sheet and keeps the account and theme cards within the pane at every breakpoint', async () => {
  await page.viewport(320, 740);
  root.innerHTML = renderToString(<RemoteSettings />);
  const field = page.getByRole('textbox', { name: /Display name/ });
  const original = field.element();
  await act(() => hydrate(<RemoteSettings />, root));
  expect(field.element()).toBe(original);
  expect(fetcher.load).not.toHaveBeenCalled();
  await expect.element(field).toHaveValue('Listener');
  await expect
    .element(page.getByRole('button', { name: 'Save' }))
    .toBeDisabled();
  await document.fonts.ready;
  const dialog = page.getByRole('dialog').element();
  await Promise.all(
    dialog.getAnimations().map((animation) => animation.finished),
  );
  const sidebar = root.querySelector('nav');
  if (!sidebar) throw new Error('Missing settings navigation');
  expect(
    Array.from(root.querySelectorAll('[data-section]'), (node) =>
      node.getAttribute('data-section'),
    ),
  ).toEqual(['general', 'appearance']);
  for (const width of [320, 390, 640, 768, 1280]) {
    await page.viewport(width, 740);
    expect(sidebar.clientWidth > 0).toBe(width >= 640);
    expect(
      page.getByRole('combobox', { name: 'Search settings' }).elements(),
    ).toHaveLength(1);
    expect(dialog.scrollWidth).toBe(dialog.clientWidth);
    for (const field of root.querySelectorAll(
      'form, fieldset, fieldset button, [data-section]',
    )) {
      expect(field.scrollWidth, field.tagName).toBeLessThanOrEqual(
        field.clientWidth + 1,
      );
    }
  }
});

it('enables reset when an existing device preference is restored during hydration', async () => {
  await page.viewport(390, 740);
  root.innerHTML = renderToString(<RemoteSettings />);
  const reset = page.getByRole('button', { name: 'Reset' });
  await expect.element(reset).toBeDisabled();
  useChatPreferenceStore.getState().setEnabled(false);
  await act(() => hydrate(<RemoteSettings />, root));
  await expect.element(reset).toBeEnabled();
  await reset.click();
  expect(useChatPreferenceStore.getState().enabled).toBe(true);
  await expect.element(reset).toBeDisabled();
});

it('keeps name edits through revalidation and failed saves on the supplied profile route', async () => {
  const settings = () => (
    <WebSettingsDialog
      profilePath="/admin/resources/profile"
      defaults={{ hasChanges: false, restore: vi.fn() }}
      onClose={close}
    />
  );
  await act(() => render(settings(), root));
  expect(fetcher.load).toHaveBeenCalledExactlyOnceWith(
    '/admin/resources/profile',
  );
  const name = page.getByRole('textbox', { name: /Display name/ });
  const save = page.getByRole('button', { name: 'Save' });
  await expect.element(name).toBeDisabled();
  fetcher.data = { profile: { name: 'Alex' } };
  await act(() => render(settings(), root));
  await expect.element(name).toHaveValue('Alex');
  await name.fill('  ');
  await expect.element(save).toBeDisabled();
  await name.fill('Alex ');
  await expect.element(save).toBeDisabled();
  await name.fill('River');
  // Other room actions can revalidate this fetcher while a draft is in progress.
  fetcher.data = { profile: { name: 'Alex' } };
  await act(() => render(settings(), root));
  await expect.element(name).toHaveValue('River');
  await save.click();
  expect(fetcher.submit).toHaveBeenCalledExactlyOnceWith(
    root.querySelector('form'),
    {
      action: '/admin/resources/profile',
      method: 'post',
    },
  );
  fetcher.state = 'submitting';
  await act(() => render(settings(), root));
  await expect.element(name).toBeDisabled();
  fetcher.state = 'idle';
  fetcher.data = { error: 'Please choose another name.' };
  await act(() => render(settings(), root));
  await expect
    .element(page.getByRole('alert'))
    .toHaveTextContent('Please choose another name.');
  await expect.element(name).toHaveValue('River');
  await expect.element(save).toBeEnabled();
  fetcher.data = { profile: { name: 'River' } };
  await act(() => render(settings(), root));
  await expect.element(save).toBeDisabled();
  expect(root.querySelector('nav')?.textContent).toContain('River');
});

it.each([390, 1280])(
  'searches only the available controls, jumps from the keyboard and clears before closing at %i px',
  async (width) => {
    await page.viewport(width, 740);
    await act(() => render(<RemoteSettings />, root));
    await userEvent.keyboard('/');
    const search = page.getByRole('combobox', { name: 'Search settings' });
    await expect.element(search).toHaveFocus();
    await search.fill('playback');
    await expect
      .element(page.getByRole('status'))
      .toHaveTextContent('No settings found');
    await userEvent.keyboard('{Escape}');
    expect(close).not.toHaveBeenCalled();
    await expect.element(search).toHaveValue('');
    await search.fill('appearance');
    await expect.element(page.getByRole('listbox')).toBeVisible();
    await userEvent.keyboard('{ArrowDown}');
    const id = search.element().getAttribute('aria-activedescendant');
    expect(id).toBeTruthy();
    const selected = document.getElementById(id ?? '');
    expect(selected?.textContent).toContain('Show chat');
    expect(selected?.getClientRects().length).toBe(1);
    await userEvent.keyboard('{Enter}');
    await expect
      .poll(() => document.activeElement?.id)
      .toBe('setting-show-chat');
    await expect.element(search).toHaveValue('');
    await userEvent.keyboard('{Escape}');
    expect(close).toHaveBeenCalledOnce();
  },
);

it('restores only local theme and chat preferences and keeps keyboard focus inside the dialog', async () => {
  await page.viewport(1280, 800);
  const opener = document.createElement('button');
  root.before(opener);
  opener.focus();
  await act(() => render(<RemoteSettings />, root));
  const chat = page.getByRole('switch', { name: 'Show chat' });
  const reset = page.getByRole('button', { name: 'Restore defaults' });
  await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
  await expect.element(chat).toHaveFocus();
  await userEvent.keyboard('{Tab}');
  await expect.element(page.getByRole('combobox')).toHaveFocus();
  await expect.element(reset).toBeDisabled();
  await page.getByRole('button', { name: /^Dark/ }).click();
  await chat.click();
  await expect.element(chat).toHaveAttribute('aria-checked', 'false');
  expect(document.documentElement.classList.contains('dark')).toBe(true);
  await reset.click();
  await expect.element(chat).toHaveAttribute('aria-checked', 'true');
  await expect
    .element(page.getByRole('button', { name: /^Auto/ }))
    .toHaveAttribute('aria-pressed', 'true');
  await expect.element(reset).toBeDisabled();
  expect(fetcher.submit).not.toHaveBeenCalled();
  render(null, root);
  expect(document.activeElement).toBe(opener);
  opener.remove();
});
