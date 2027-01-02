import { api as controller } from '@vibes/api';
import type { Providers } from '@vibes/models';
import { beforeEach, expect, it, vi } from 'vitest';
import { mobileApi } from '@/lib/api';
import { loadSearch } from './load-search';

const calls = vi.hoisted(() => ({
  search: vi.fn(),
  item: vi.fn(),
  playlist: vi.fn(),
  details: vi.fn(),
  createSearch: vi.fn(),
  createPlaylist: vi.fn(),
}));
vi.mock('@/lib/api', () => ({
  mobileApi: { kind: 'phone' },
  getRequestErrorMessage: (_: Error, message: string) => message,
  getRemoteRequestErrorMessage: () => 'Pair again.',
}));
vi.mock('@vibes/api', () => ({
  api: { kind: 'controller' },
  createProviderSearchRequest: calls.createSearch,
  createProviderItemRequest: () => calls.item,
  createProviderPlaylistRequest: calls.createPlaylist,
  getAPIErrorResponse: calls.details,
}));

const providers: Providers = ['youtube', 'soundcloud'];
const room = {
  id: 'studio',
  roomType: 'MUSIC' as const,
  settings: { enabledSources: providers, playlistImport: true },
};
const search = {
  room,
  providers,
  query: 'guitar',
  provider: 'youtube' as const,
};
const signal = new AbortController().signal;
const playlistUrl = 'https://www.youtube.com/playlist?list=night';
const trackUrl = 'https://soundcloud.com/example/track';
beforeEach(() => {
  vi.resetAllMocks();
  calls.createSearch.mockReturnValue(calls.search);
  calls.createPlaylist.mockReturnValue(calls.playlist);
  calls.search.mockResolvedValue([null, []]);
});

it('uses the supplied snapshot for local and paired searches without refetching the room', async () => {
  await loadSearch(search, signal);
  expect(calls.createSearch).toHaveBeenCalledWith(mobileApi);
  expect(calls.search).toHaveBeenCalledExactlyOnceWith(
    room.id,
    search.provider,
    search.query,
    { signal },
  );
  calls.search.mockResolvedValueOnce([new Error('expired'), null]);
  expect(await loadSearch({ ...search, controller }, signal)).toEqual({
    data: null,
    error: 'Pair again.',
  });
  expect(calls.createSearch).toHaveBeenLastCalledWith(controller);
  expect(calls.search).toHaveBeenCalledTimes(2);
});

it('checks the provider selected by the link, room settings and available sources before making requests', async () => {
  const watch = { ...room, roomType: 'WATCH' as const };
  for (const input of [
    { ...search, room: watch, provider: 'soundcloud' as const },
    { ...search, room: watch, query: trackUrl },
    { ...search, query: trackUrl, providers: ['youtube'] as Providers },
    {
      ...search,
      query: playlistUrl,
      room: { ...room, settings: { ...room.settings, playlistImport: false } },
    },
    {
      ...search,
      room: { ...room, settings: { ...room.settings, enabledSources: [] } },
    },
    { ...search, query: 'ab' },
  ]) {
    const result = await loadSearch(input, signal);
    expect(result.data).toBeNull();
    expect(result.error).toBeTruthy();
  }
  expect(calls.search).not.toHaveBeenCalled();
  expect(calls.playlist).not.toHaveBeenCalled();
  expect(calls.item).not.toHaveBeenCalled();
});

it('resolves a pasted track with its provider and cancellation signal', async () => {
  const item = { id: 'track', source: 'soundcloud' };
  calls.item.mockResolvedValueOnce([null, item]);
  const result = await loadSearch({ ...search, query: trackUrl }, signal);
  expect(calls.item).toHaveBeenCalledExactlyOnceWith('soundcloud', trackUrl, {
    signal,
  });
  expect(result.data).toMatchObject({
    provider: 'soundcloud',
    results: [item],
  });
  expect(calls.search).not.toHaveBeenCalled();
});

it('retries an authenticated playlist on the same player and caps the visible results', async () => {
  const request = { ...search, query: playlistUrl, controller };
  calls.playlist.mockResolvedValueOnce([new Error('auth'), null]);
  calls.details.mockResolvedValueOnce({
    error: 'playlist_authentication_required',
  });
  expect((await loadSearch(request, signal)).data?.authenticationRequired).toBe(
    true,
  );
  const items = Array.from({ length: 110 }, (_, index) => ({
    id: String(index),
  }));
  calls.playlist.mockResolvedValueOnce([null, { items }]);
  const result = await loadSearch(
    { ...request, playlistAuthorization: 'receipt' },
    signal,
  );
  expect(calls.createPlaylist).toHaveBeenLastCalledWith(controller);
  expect(calls.playlist).toHaveBeenLastCalledWith('youtube', 'night', 'MUSIC', {
    signal,
    playlistAuthorization: 'receipt',
  });
  expect(result.data?.results).toHaveLength(100);
  expect(result.data?.playlist?.items).toHaveLength(110);
});
