import { api, createApiClientWithBaseUrl } from '@vibes/api';
import { expect, it, vi } from 'vitest';
import { clientAction } from './clientAction';

it('preserves the server cooldown for launcher searches through the room action', async ({
  onTestFinished,
}) => {
  const fetcher = vi.fn(async () =>
    Response.json(
      {
        namespace: 'vibes-backend',
        error: 'rate_limit',
        message: 'Too many requests.',
        propagate: true,
      },
      { status: 429, headers: { 'Retry-After': '2' } },
    ),
  );
  const { v2 } = createApiClientWithBaseUrl('https://example.test', {
    fetcher,
  });
  const search = vi.spyOn(api.v2, 'get').mockImplementation(v2.get.bind(v2));
  onTestFinished(() => search.mockRestore());
  const request = new Request('https://example.test/room', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      intent: 'search',
      provider: 'youtube',
      prompt: 'night train',
    }),
  });
  const result = await clientAction({
    request,
    params: { id: 'room' },
    signal: request.signal,
    serverAction: async () => {
      throw new Error('Unexpected server action');
    },
  });
  expect(fetcher).toHaveBeenCalledOnce();
  expect(result).toMatchObject({
    intent: 'search',
    retryAfterMs: 2000,
    error: expect.stringContaining('2 seconds'),
  });
});

it.each([
  { report: {}, expected: {} },
  {
    report: { errorCode: '101', playlistItemId: 'failed-video' },
    expected: { errorCode: '101', playlistItemId: 'failed-video' },
  },
  {
    report: { errorCode: 'soundcloud_error', playlistItemId: 'failed-track' },
    expected: { errorCode: 'soundcloud_error', playlistItemId: 'failed-track' },
  },
  { report: { errorCode: '101' }, expected: {} },
])('forwards a scoped skip error $report', async ({ report, expected }) => {
  const post = vi
    .spyOn(api.v2, 'post')
    .mockResolvedValue([new Error('Request failed'), null]);
  const request = new Request('https://example.test/room', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ intent: 'skip', ...report }),
  });
  await clientAction({
    request,
    params: { id: 'room' },
    signal: request.signal,
    serverAction: async () => {
      throw new Error('Unexpected server action');
    },
  });
  expect(post).toHaveBeenCalledWith(
    '/rooms/{id}/skips',
    { id: 'room' },
    expected,
    { signal: request.signal },
  );
});
