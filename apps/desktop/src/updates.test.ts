import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const provider = vi.hoisted(() => ({
  check: vi.fn(),
  downloadAndInstall: vi.fn(),
  close: vi.fn(),
  relaunch: vi.fn(),
}));
vi.mock('@tauri-apps/plugin-updater', () => ({ check: provider.check }));
vi.mock('@tauri-apps/api/core', () => ({
  invoke: (command: string) =>
    command === 'relaunch' ? provider.relaunch() : Promise.reject(command),
}));

beforeEach(() => {
  vi.resetModules();
  vi.resetAllMocks();
  vi.useFakeTimers();
  vi.stubGlobal(
    'window',
    Object.assign(new EventTarget(), { setTimeout, setInterval }),
  );
  provider.check.mockResolvedValue({
    version: '0.3.0',
    body: 'Release notes',
    downloadAndInstall: provider.downloadAndInstall,
    close: provider.close,
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('announces an update in the background without downloading it', async () => {
  const updates = await import('./updates');
  updates.startUpdates(true);
  await vi.advanceTimersByTimeAsync(15000);
  expect(provider.check).toHaveBeenCalledOnce();
  expect(updates.updateState()).toMatchObject({
    status: 'available',
    version: '0.3.0',
  });
  expect(provider.downloadAndInstall).not.toHaveBeenCalled();
  expect(provider.relaunch).not.toHaveBeenCalled();
  window.dispatchEvent(new Event('pagehide'));
  await vi.advanceTimersByTimeAsync(3600000);
  expect(provider.check).toHaveBeenCalledOnce();
});

it('downloads, installs and restarts in one click', async () => {
  const updates = await import('./updates');
  await updates.installUpdate();
  expect(provider.downloadAndInstall).not.toHaveBeenCalled();
  await updates.checkUpdate();
  await updates.installUpdate();
  expect(provider.downloadAndInstall).toHaveBeenCalledOnce();
  expect(provider.relaunch).toHaveBeenCalledOnce();
  expect(updates.updateState().status).toBe('installing');
});

it('reports no update', async () => {
  provider.check.mockResolvedValueOnce(null);
  const updates = await import('./updates');
  await updates.checkUpdate();
  expect(updates.updateState().status).toBe('idle');
});

it('keeps a failed update retryable and never restarts', async () => {
  provider.downloadAndInstall.mockRejectedValueOnce(new Error('offline'));
  const updates = await import('./updates');
  await updates.checkUpdate();
  await updates.installUpdate();
  expect(updates.updateState().status).toBe('available');
  expect(provider.relaunch).not.toHaveBeenCalled();
  await updates.installUpdate();
  expect(provider.relaunch).toHaveBeenCalledOnce();
});

it('keeps unsigned local builds off the release feed', async () => {
  const updates = await import('./updates');
  updates.startUpdates(false);
  await updates.checkUpdate();
  expect(provider.check).not.toHaveBeenCalled();
  expect(updates.updateState().status).toBe('disabled');
});
