import { useRoomStore } from '@vibes/shared';
import { type ComponentChildren, render } from 'preact';
import { afterEach, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import '../../index.css';
import { useDesktopUiStore } from '../../stores/desktopUiStore';
import type { WindowsTitleBar } from '../../utils/desktopBridge';
import { DesktopShell } from './DesktopShell';

let location = new URL('https://desktop.test/library');
vi.mock('@kasperrt/smolter/preact', () => ({
  useNavigate: () => vi.fn(),
  useURLLocation: () => location,
  Link: ({ to, ...props }: { to: string; children: ComponentChildren }) => (
    <a {...props} href={to} />
  ),
}));
vi.mock('./RoomPreviewPanel', () => ({ RoomPreviewPanel: () => null }));
vi.mock('./DesktopSettingsOverlay', () => ({
  DesktopSettingsOverlay: () => null,
}));
vi.mock('../remote/RemoteControlProvider', () => ({
  useRemoteControl: () => ({ remote: { enabled: true, paired: true } }),
}));

const root = document.createElement('div');
const button = (name: string) =>
  page.getByRole('button', { name, exact: true });

function mount(titleBar?: WindowsTitleBar) {
  vi.stubGlobal('zoffDesktop', {
    platform: titleBar ? 'Win32' : 'MacIntel',
    updateState: () => null,
    titleBar,
  });
  document.body.append(root);
  render(<DesktopShell>Content</DesktopShell>, root);
}

function controls() {
  return {
    install: vi.fn(async () => {}),
    popup: vi.fn(async () => {}),
    minimize: vi.fn(async () => {}),
    isMaximized: vi.fn(async () => false),
    toggleMaximize: vi.fn(async () => {}),
    close: vi.fn(async () => {}),
  } satisfies WindowsTitleBar;
}

afterEach(() => {
  render(null, root);
  root.remove();
  vi.unstubAllGlobals();
  location = new URL('https://desktop.test/library');
  useDesktopUiStore.getState().setSidebarOpen(true);
  useRoomStore.getState().reset();
});

it.each([900, 1360])(
  'fits one title bar at %i px with the remote connected',
  async (width) => {
    await page.viewport(width, 700);
    const bar = controls();
    mount(bar);
    const menu = button('Zoff menu');
    await expect.element(menu).toBeVisible();
    const toolbar = page.getByRole('banner').element().getBoundingClientRect();
    const sidebar = page
      .getByRole('complementary')
      .element()
      .getBoundingClientRect();
    const search = page
      .getByRole('searchbox')
      .element()
      .getBoundingClientRect();
    const minimize = button('Minimize').element().getBoundingClientRect();
    const close = button('Quit Zoff').element().getBoundingClientRect();
    expect(toolbar.left).toBe(0);
    expect(
      getComputedStyle(page.getByRole('banner').element()).getPropertyValue(
        'app-region',
      ),
    ).toBe('drag');
    expect(
      getComputedStyle(menu.element()).getPropertyValue('app-region'),
    ).toBe('no-drag');
    expect(toolbar.bottom).toBe(sidebar.top);
    expect(close.right).toBe(width);
    expect(
      getComputedStyle(
        page.getByRole('group', { name: 'Window controls' }).element(),
      ).getPropertyValue('app-region'),
    ).toBe('no-drag');
    expect(search.right).toBeLessThan(minimize.left);
    expect(document.body.scrollWidth).toBe(width);
    const left = menu.element().getBoundingClientRect().left;
    await button('Hide sidebar').click();
    await expect.element(button('Show sidebar')).toBeVisible();
    expect(menu.element().getBoundingClientRect().left).toBe(left);
    expect(bar.install).toHaveBeenCalledTimes(1);
    await menu.click();
    expect(bar.popup).toHaveBeenCalledWith({
      x: left,
      y: menu.element().getBoundingClientRect().bottom + 4,
    });
    await userEvent.keyboard('{F10}');
    expect(bar.popup).toHaveBeenCalledTimes(2);
  },
);

it.each([900, 1120])(
  'truncates a long room name before the actions at %i px',
  async (width) => {
    await page.viewport(width, 600);
    location = new URL('https://desktop.test/cinema');
    const name = 'A very long room name '.repeat(4).trim();
    useRoomStore.getState().setRoom({
      id: 'cinema',
      name,
      roomType: 'WATCH',
      flagged: true,
      mode: 'server',
      createdAt: '2026-01-01T00:00:00Z',
      hasPassword: false,
      isGenerating: false,
      generationCount: 0,
      roomGenerationMaxDailyCount: 5,
      roomGenerationMaxExistingPlaylistItems: 60,
      settings: {
        skipAllowed: true,
        democraticSkip: true,
        skipVoteThreshold: 0.5,
        maxContinuousAdds: 0,
        removeOnPlay: false,
        allowDuplicates: true,
        enabledSources: ['youtube'],
        public: true,
        playlistImport: true,
      },
    });
    mount(controls());
    const title = page.getByRole('heading', { name }).element();
    expect(title.clientWidth).toBeGreaterThan(0);
    expect(title.clientWidth).toBeLessThan(title.scrollWidth);
    expect(
      button('More room actions').element().getBoundingClientRect().right,
    ).toBeLessThan(button('Minimize').element().getBoundingClientRect().left);
    expect(document.body.scrollWidth).toBe(width);
  },
);

it('dispatches native actions and follows maximize changes made outside the app', async () => {
  const bar = controls();
  mount(bar);
  await expect
    .element(button('Minimize'))
    .toHaveAttribute('title', 'Minimize and keep playing');
  await button('Minimize').click();
  expect(bar.close).not.toHaveBeenCalled();
  await button('Maximize').click();
  expect(bar.minimize).toHaveBeenCalledOnce();
  expect(bar.toggleMaximize).toHaveBeenCalledOnce();
  bar.isMaximized.mockResolvedValue(true);
  window.dispatchEvent(new Event('resize'));
  await button('Restore down').click();
  expect(bar.toggleMaximize).toHaveBeenCalledTimes(2);
  await expect
    .element(button('Quit Zoff'))
    .toHaveAttribute('title', 'Quit Zoff (Alt+F4)');
  await button('Quit Zoff').click();
  expect(bar.close).toHaveBeenCalledOnce();
  expect(bar.minimize).toHaveBeenCalledOnce();
});

it('keeps cinema mode free of window controls', async () => {
  location = new URL('https://desktop.test/music?view=party');
  mount(controls());
  await expect.element(button('Zoff menu')).not.toBeInTheDocument();
  await expect.element(button('Quit Zoff')).not.toBeInTheDocument();
});

it('keeps the standard layout on other platforms or if setup fails', async () => {
  mount();
  await expect
    .element(page.getByRole('link', { name: 'Zoff library' }))
    .toBeVisible();
  await expect.element(button('Quit Zoff')).not.toBeInTheDocument();
  render(null, root);
  const bar = controls();
  bar.install.mockRejectedValue(new Error('Native title bar unavailable'));
  mount(bar);
  await expect.element(button('Zoff menu')).not.toBeInTheDocument();
  await expect.element(button('Quit Zoff')).not.toBeInTheDocument();
  await expect.element(button('Hide sidebar')).toBeVisible();
});
