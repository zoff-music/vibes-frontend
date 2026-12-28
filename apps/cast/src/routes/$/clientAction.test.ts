import { plausibleClient } from '@vibes/api';
import { expect, it, vi } from 'vitest';
import { clientAction } from './clientAction';

it('reports Cast playback through the action without disclosing the Cast token', async () => {
  const track = vi.spyOn(plausibleClient, 'trackPlayback').mockResolvedValue();
  const form = new FormData();
  form.set('intent', 'trackPlayback');
  form.set('roomId', 'My room');
  const request = new Request('https://example.org/?castToken=private', {
    method: 'POST',
    body: form,
  });

  const result = await clientAction({
    request,
    signal: request.signal,
    params: {},
    serverAction: vi.fn(),
  });
  expect(result).toEqual({ intent: 'trackPlayback', ok: true });
  expect(track).toHaveBeenCalledExactlyOnceWith({
    path: '/my%20room',
    surface: 'cast',
    app_platform: 'google-cast',
    device_class: 'tv',
  });
});
