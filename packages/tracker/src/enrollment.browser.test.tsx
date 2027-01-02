import type { Measurement } from '@vibes/models';
import { afterEach, expect, it, vi } from 'vitest';
import { enrollmentKey, labelSetup } from './enrollment';
import { submitSnapshot } from './submit';

function setup(): Measurement {
  return {
    viewId: crypto.randomUUID(),
    visitId: crypto.randomUUID(),
    page: 'create',
    source: 'google',
    entry: 'home',
    device: 'narrow',
    variant: 'control',
    activeMs: 0,
    depth: 0,
    clicks: 0,
    seen: 0,
    clicked: 0,
    present: 32,
    submitted: false,
    created: false,
  };
}

afterEach(() => {
  // biome-ignore lint/suspicious/noDocumentCookie: clear the test flag synchronously on all browser targets.
  document.cookie = '__Host-zoff_start_seen_v1=; Path=/; Max-Age=0; Secure';
  sessionStorage.removeItem(enrollmentKey);
  localStorage.removeItem('plausible_ignore');
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('attributes one setup visit through reloads and late successes without persisting its ID', async () => {
  const initial = setup();
  const first = await labelSetup(initial);
  expect(first.variant).toBe('start-v1-control');
  expect(document.cookie).toContain('__Host-zoff_start_seen_v1=1');
  expect(document.cookie).not.toContain(initial.visitId);
  const reload = await labelSetup({ ...initial, viewId: crypto.randomUUID() });
  expect(reload.variant).toBe(first.variant);
  expect((await labelSetup({ ...initial, variant: 'shortcut' })).variant).toBe(
    'shortcut',
  );
  expect((await labelSetup(setup())).variant).toBe('control');
  const late = await labelSetup({ ...initial, submitted: true, created: true });
  expect(late).toMatchObject({ ...first, submitted: true, created: true });
  sessionStorage.removeItem(enrollmentKey);
  expect((await labelSetup(setup())).variant).toBe('control');
});

it('serializes competing visits and credits only one first visit', async () => {
  const visits = await Promise.all([labelSetup(setup()), labelSetup(setup())]);
  expect(visits.map((row) => row.variant).sort()).toEqual([
    'control',
    'start-v1-control',
  ]);
});

it('never enrolls opted-out browsers, unassigned forms or other pages', async () => {
  await labelSetup({ ...setup(), page: 'home', variant: '' });
  await labelSetup({ ...setup(), variant: '' });
  localStorage.setItem('plausible_ignore', 'true');
  expect((await labelSetup(setup())).variant).toBe('control');
  expect(document.cookie).not.toContain('zoff_start_seen');
  expect(sessionStorage.getItem(enrollmentKey)).toBeNull();
});

it('keeps blocked storage out of the first-visit sample', async () => {
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('Blocked');
  });
  expect((await labelSetup(setup())).variant).toBe('control');
  expect(document.cookie).not.toContain('zoff_start_seen');
});

it('labels the API payload without accepting a forged enrollment from the form', async () => {
  const post = vi.fn(async () => new Response(null, { status: 204 }));
  vi.stubGlobal('fetch', post);
  const first = { ...setup(), variant: 'shortcut' };
  expect(
    await submitSnapshot(
      JSON.stringify({ ...first, variant: 'start-v1-shortcut' }),
    ),
  ).toBe(false);
  expect(await submitSnapshot(JSON.stringify(first))).toBe(true);
  expect(post).toHaveBeenCalledTimes(1);
  expect(post).toHaveBeenCalledWith(
    '/api/v1/measurements',
    expect.objectContaining({
      credentials: 'omit',
      body: expect.stringContaining('"variant":"start-v1-shortcut"'),
    }),
  );
});
