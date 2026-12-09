import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import {
  publishedDesktopVersion,
  resetPublishedDesktopVersion,
} from './publishedVersion';

const fetchMock = vi.fn();

beforeEach(() => {
  resetPublishedDesktopVersion();
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllGlobals();
});

it('returns the published version from the update feed', async () => {
  fetchMock.mockResolvedValue(Response.json({ version: '0.0.1' }));
  expect(await publishedDesktopVersion()).toBe('0.0.1');
  expect(await publishedDesktopVersion()).toBe('0.0.1');
  expect(fetchMock).toHaveBeenCalledOnce();
});

it('hides downloads until the feed exists', async () => {
  fetchMock.mockResolvedValue(new Response('missing', { status: 404 }));
  expect(await publishedDesktopVersion()).toBeNull();
});

it('hides downloads when the feed is unreachable or malformed', async () => {
  fetchMock.mockRejectedValueOnce(new Error('offline'));
  expect(await publishedDesktopVersion()).toBeNull();
  resetPublishedDesktopVersion();
  fetchMock.mockResolvedValueOnce(Response.json({ version: 'latest' }));
  expect(await publishedDesktopVersion()).toBeNull();
});
