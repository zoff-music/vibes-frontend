import type { Measurement } from '@vibes/models';
import { afterEach, expect, it, vi } from 'vitest';
import { clientAction } from './clientAction';

const snapshot: Measurement = {
  viewId: crypto.randomUUID(),
  visitId: crypto.randomUUID(),
  source: 'google',
  entry: 'listening',
  page: 'create',
  variant: 'shortcut',
  device: 'narrow',
  activeMs: 520,
  depth: 50,
  present: 32,
  seen: 32,
  clicked: 32,
  clicks: 2,
  submitted: true,
  created: false,
};

function submit(value: string) {
  const body = new FormData();
  body.set('snapshot', value);
  const request = new Request('https://example.test/resources/measurements', {
    body,
    method: 'POST',
  });
  return clientAction({
    request,
    signal: request.signal,
    params: {},
    serverAction: async () => {
      throw new Error('Unexpected server submission');
    },
  });
}

afterEach(() => vi.unstubAllGlobals());

it('sends a bounded snapshot without application credentials or referrer', async () => {
  const post = vi.fn(async () => new Response(null, { status: 204 }));
  vi.stubGlobal('fetch', post);
  expect(await submit(JSON.stringify(snapshot))).toMatchObject({ ok: true });
  expect(post).toHaveBeenCalledWith(
    '/api/v1/measurements',
    expect.objectContaining({
      body: expect.any(String),
      method: 'POST',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      keepalive: true,
    }),
  );
});

it('rejects free text and unknown properties before transmission', async () => {
  const post = vi.fn();
  vi.stubGlobal('fetch', post);
  for (const value of [
    'invalid',
    JSON.stringify({ ...snapshot, roomName: 'private' }),
    JSON.stringify({ ...snapshot, page: '/some-room' }),
  ]) {
    expect(await submit(value)).toMatchObject({ ok: false });
  }
  expect(post).not.toHaveBeenCalled();
});
