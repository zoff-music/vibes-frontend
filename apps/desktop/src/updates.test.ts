import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const provider = vi.hoisted(() => ({
  check: vi.fn(),
  download: vi.fn(),
  install: vi.fn(),
  close: vi.fn(),
  relaunch: vi.fn(),
}));
vi.mock('@tauri-apps/plugin-updater', () => ({ check: provider.check }));
vi.mock('@tauri-apps/plugin-process', () => ({ relaunch: provider.relaunch }));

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
    download: provider.download,
    install: provider.install,
    close: provider.close,
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('checks in the background without downloading or installing', async () => {
  const updates = await import('./updates');
  updates.startUpdates(true);
  await vi.advanceTimersByTimeAsync(15000);
  expect(provider.check).toHaveBeenCalledOnce();
  expect(updates.updateState().status).toBe('available');
  expect(provider.download).not.toHaveBeenCalled();
  expect(provider.install).not.toHaveBeenCalled();
  window.dispatchEvent(new Event('pagehide'));
  await vi.advanceTimersByTimeAsync(3600000);
  expect(provider.check).toHaveBeenCalledOnce();
});

it('requires download before explicit install and restart', async () => {
  const updates = await import('./updates');
  await updates.installUpdate();
  expect(provider.install).not.toHaveBeenCalled();
  await updates.checkUpdate();
  await updates.downloadUpdate();
  expect(updates.updateState().status).toBe('ready');
  expect(provider.install).not.toHaveBeenCalled();
  await updates.installUpdate();
  expect(provider.install).toHaveBeenCalledOnce();
  expect(provider.relaunch).toHaveBeenCalledOnce();
});

it('keeps a failed download retryable and never restarts', async () => {
  provider.download.mockRejectedValueOnce(new Error('offline'));
  const updates = await import('./updates');
  await updates.checkUpdate();
  await updates.downloadUpdate();
  expect(updates.updateState().status).toBe('error');
  await updates.installUpdate();
  expect(provider.relaunch).not.toHaveBeenCalled();
  await updates.downloadUpdate();
  expect(updates.updateState().status).toBe('ready');
});

it('keeps unsigned local builds off the release feed', async () => {
  const updates = await import('./updates');
  updates.startUpdates(false);
  await updates.checkUpdate();
  expect(provider.check).not.toHaveBeenCalled();
  expect(updates.updateState().status).toBe('disabled');
});
