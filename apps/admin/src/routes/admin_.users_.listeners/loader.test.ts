import { expect, it, vi } from 'vitest';
import { loader } from './loader';

const get = vi.hoisted(() => vi.fn());
vi.mock('../../http.server', () => ({ getServerApi: () => ({ get }) }));
vi.mock('@vibes/api', () => ({
  getHttpError: (response: Response) => ({ response }),
}));

function load(from: number) {
  const request = new Request(
    `https://example.test/admin/users/listeners?from=${from}`,
    { headers: { Cookie: 'session=fixture' } },
  );
  return loader({ request, signal: request.signal, params: {} });
}

it('forwards the session and requests just one page of listeners', async () => {
  const listeners = {
    entries: [
      { roomName: 'Jazz', roomId: 'room', client: 'cast', name: 'Alex' },
    ],
    total: 16,
    count: 1,
    from: 15,
    to: 15,
  };
  get.mockResolvedValueOnce([null, listeners]);
  expect(await load(15)).toEqual({ listeners });
  expect(get).toHaveBeenCalledWith(
    '/admin/listeners',
    { $search: { from: 15, to: 29 } },
    expect.objectContaining({ headers: { Cookie: 'session=fixture' } }),
  );
});

it.each([401, 403])('redirects to sign in on %i', async (status) => {
  get.mockResolvedValueOnce([new Response(null, { status }), null]);
  const result = await load(0);
  expect(result).toBeInstanceOf(Response);
  if (result instanceof Response)
    expect(result.headers.get('location')).toBe('/admin/login');
});

it('returns to the last page after listeners leave', async () => {
  get.mockResolvedValueOnce([
    null,
    { entries: [], total: 16, count: 0, from: 30, to: 30 },
  ]);
  const result = await load(30);
  expect(result).toBeInstanceOf(Response);
  if (result instanceof Response)
    expect(result.headers.get('location')).toBe(
      '/admin/users/listeners?from=15',
    );
});

it('rejects invalid ranges before fetching', async () => {
  const calls = get.mock.calls.length;
  await expect(load(-1)).rejects.toMatchObject({ status: 400 });
  expect(get).toHaveBeenCalledTimes(calls);
});
