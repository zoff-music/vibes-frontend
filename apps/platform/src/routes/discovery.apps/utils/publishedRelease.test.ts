import { getDesktopRelease } from '@vibes/api';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import {
  publishedDesktopRelease,
  resetPublishedDesktopRelease,
} from './publishedRelease';

const fetchMock = vi.fn();

beforeEach(() => {
  resetPublishedDesktopRelease();
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllGlobals();
});

it('returns a cached publication synchronously on repeat navigation', async () => {
  fetchMock.mockResolvedValue(Response.json({ version: '0.0.1' }));
  expect(await publishedDesktopRelease(getDesktopRelease)).toEqual({
    version: '0.0.1',
    raycast: null,
  });
  expect(publishedDesktopRelease(getDesktopRelease)).toEqual({
    version: '0.0.1',
    raycast: null,
  });
  expect(fetchMock).toHaveBeenCalledOnce();
});

it('hides downloads until the feed exists', async () => {
  fetchMock.mockResolvedValue(new Response('missing', { status: 404 }));
  expect(await publishedDesktopRelease(getDesktopRelease)).toBeNull();
});

it('exposes the extension from the same published version as the installers', async () => {
  const url = 'https://assets.zoff.me/desktop/v0.1.27/Zoff-Raycast.rayext';
  const project =
    'https://assets.zoff.me/desktop/v0.1.27/Zoff-Raycast-Import.zip';
  fetchMock.mockResolvedValue(
    Response.json({
      version: '0.1.27',
      extensions: {
        raycast: { url, signature: 'signed' },
        raycastImport: { url: project, signature: 'signed' },
      },
    }),
  );
  expect(await publishedDesktopRelease(getDesktopRelease)).toEqual({
    version: '0.1.27',
    raycast: { bundle: url, project },
  });
  expect(fetchMock.mock.calls[0]?.[0]).toMatchObject({
    url: 'https://assets.zoff.me/desktop/latest.json',
    credentials: 'omit',
  });
});

it.each([
  { url: 'https://untrusted.example/Zoff-Raycast.rayext', signature: 'signed' },
  {
    url: 'https://assets.zoff.me/desktop/v0.1.26/Zoff-Raycast.rayext',
    signature: 'signed',
  },
  {
    url: 'https://assets.zoff.me/desktop/v0.1.27/Zoff-Raycast.rayext',
    signature: '',
  },
])(
  'keeps the app links when the extension entry is invalid',
  async (raycast) => {
    fetchMock.mockResolvedValue(
      Response.json({ version: '0.1.27', extensions: { raycast } }),
    );
    expect(await publishedDesktopRelease(getDesktopRelease)).toEqual({
      version: '0.1.27',
      raycast: null,
    });
  },
);

it('hides downloads when the feed is unreachable or malformed', async () => {
  fetchMock.mockRejectedValueOnce(new Error('offline'));
  expect(await publishedDesktopRelease(getDesktopRelease)).toBeNull();
  resetPublishedDesktopRelease();
  fetchMock.mockResolvedValueOnce(Response.json({ version: 'latest' }));
  expect(await publishedDesktopRelease(getDesktopRelease)).toBeNull();
});
