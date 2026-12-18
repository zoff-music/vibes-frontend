import { expect, it, vi } from 'vitest';
import { deviceSettingsHref } from '../utils/deviceSettings';
import { shouldRevalidate } from '../utils/shouldRevalidate';
import { loader } from './loader';

const get = vi.hoisted(() =>
  vi.fn(async (resource: string) => {
    if (resource === '/admin/sessions') return [null, { authorized: false }];
    if (resource === '/sessions') return [null, { name: 'Listener' }];
    throw new Error('Unexpected API request');
  }),
);
vi.mock('../http.server', () => ({ getServerApi: () => ({ get }) }));

const page = new URL(
  'https://example.test/admin/rooms?from=10&search=live#queue',
);
const settings = new URL(deviceSettingsHref(page, true), page);

it('includes the profile in the initial document only for an open settings link', async () => {
  const load = (url: URL) => {
    const request = new Request(url, {
      headers: { Cookie: 'session=fixture' },
    });
    return loader({ request, signal: request.signal, params: {} });
  };
  expect((await load(page)).sessionProfile).toBeNull();
  expect(get).toHaveBeenCalledTimes(1);
  expect((await load(settings)).sessionProfile).toEqual({ name: 'Listener' });
  expect(get).toHaveBeenCalledWith(
    '/sessions',
    null,
    expect.objectContaining({
      headers: { Cookie: 'session=fixture' },
      retry: 0,
    }),
  );
});

it('preserves the current table when opening and closing settings and reloads on filter changes', () => {
  const revalidate = (currentUrl: URL, nextUrl: URL) =>
    shouldRevalidate({
      currentUrl,
      nextUrl,
      url: nextUrl,
      reason: 'navigation',
      defaultShouldRevalidate: true,
    });
  expect(settings.searchParams.get('settings')).toBe('device');
  expect(deviceSettingsHref(settings, false)).toBe(
    '/admin/rooms?from=10&search=live#queue',
  );
  expect(revalidate(page, settings)).toBe(false);
  expect(revalidate(settings, page)).toBe(false);
  expect(revalidate(settings, new URL('?from=0', settings))).toBe(true);
});
