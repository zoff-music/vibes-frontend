import type { DesktopLauncherCommand, ProviderItem } from '@vibes/models';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createDesktopLauncher, type LauncherRoom } from './desktopLauncher';

const track: ProviderItem = {
  id: '123',
  title: 'Night train',
  publisher: 'Artist',
  duration: 'PT3M15S',
  source: 'soundcloud',
  thumbnailUrl: 'https://example.com/track.jpg',
  providerUrl: 'https://soundcloud.com/artist/night-train',
  playbackRestriction: 'region',
};

const playlistItem = {
  id: 'queued',
  title: track.title,
  sourceId: track.id,
  sourceType: track.source,
  thumbnailUrl: track.thumbnailUrl,
  duration: 195,
  addedAt: '2026-01-01T00:00:00Z',
};

function fixture() {
  const submit = vi.fn<LauncherRoom['submit']>();
  const room: LauncherRoom = {
    id: 'room',
    name: 'Friends',
    sources: ['youtube', 'soundcloud'],
    canAdd: true,
    canSkip: true,
    hasItem: true,
    isSkipping: false,
    submit,
  };
  const handle = createDesktopLauncher(() => room);
  const run = (
    command: DesktopLauncherCommand,
    expiresAt = Date.now() + 15_000,
  ) => handle({ id: 1, roomId: 'room', expiresAt, command });
  return { room, run };
}

describe('Desktop launcher', () => {
  afterEach(() => vi.useRealTimers());

  it('shares pending and repeated Spotlight queries, then sends only the latest typed text', async () => {
    vi.useFakeTimers();
    const { run, room } = fixture();
    const submit = vi.mocked(room.submit).mockResolvedValue({
      data: { intent: 'search', searchResults: [track] },
    });
    const search = (query: string) =>
      run({ action: 'search', query, provider: 'soundcloud' });
    const first = search('  Night   train ');
    const same = search('Night train');
    const reply = await first;
    expect(await same).toEqual(reply);
    expect(await search('night TRAIN')).toEqual(reply);
    expect(submit).toHaveBeenCalledOnce();
    await vi.advanceTimersByTimeAsync(350);
    const earlier = search('Night train l');
    await vi.advanceTimersByTimeAsync(350);
    const last = search('Night train live');
    await vi.advanceTimersByTimeAsync(300);
    expect(submit).toHaveBeenCalledOnce();
    await vi.advanceTimersByTimeAsync(100);
    expect(await earlier).toEqual({ room: room.name, items: [] });
    expect(await last).toMatchObject({ items: [{ title: track.title }] });
    expect(submit).toHaveBeenCalledTimes(2);
    expect(submit).toHaveBeenLastCalledWith(
      { intent: 'search', prompt: 'Night train live', provider: 'soundcloud' },
      'search',
    );
  });

  it('waits for Retry-After once and shares the retry with another launcher', async () => {
    vi.useFakeTimers();
    const { run, room } = fixture();
    const submit = vi.mocked(room.submit);
    submit
      .mockResolvedValueOnce({
        data: {
          intent: 'search',
          error: 'Try again later.',
          retryAfterMs: 2000,
        },
      })
      .mockResolvedValueOnce({
        data: { intent: 'search', searchResults: [track] },
      });
    const command = {
      action: 'search',
      query: 'train',
      provider: 'soundcloud',
    } as const;
    const search = run(command);
    await vi.advanceTimersByTimeAsync(1999);
    const repeated = run(command);
    expect(submit).toHaveBeenCalledOnce();
    await vi.advanceTimersByTimeAsync(1);
    expect(await search).toMatchObject({ items: [{ title: track.title }] });
    expect(await repeated).toEqual(await search);
    expect(submit).toHaveBeenCalledTimes(2);
  });

  it('limits retries, and never resubmits a mutation or a quota failure', async () => {
    vi.useFakeTimers();
    const { run, room } = fixture();
    const submit = vi.mocked(room.submit);
    submit.mockResolvedValue({
      data: {
        intent: 'search',
        error: 'Too many searches.',
        retryAfterMs: 1000,
      },
    });
    const search = run({ action: 'search', query: 'train' });
    await vi.runAllTimersAsync();
    expect(await search).toEqual({ error: 'Too many searches.' });
    expect(submit).toHaveBeenCalledTimes(2);
    submit.mockResolvedValueOnce({
      data: { intent: 'skip', error: 'Slow down.', retryAfterMs: 1000 },
    });
    expect(await run({ action: 'skip' })).toEqual({ error: 'Slow down.' });
    submit.mockResolvedValueOnce({
      data: { intent: 'search', error: 'Daily quota reached.' },
    });
    expect(
      await run({ action: 'search', query: 'other', provider: 'soundcloud' }),
    ).toEqual({ error: 'Daily quota reached.' });
    expect(submit).toHaveBeenCalledTimes(4);
  });

  it.each(['room', 'source', 'expiry'])(
    'drops a queued search after a change of %s',
    async (change) => {
      vi.useFakeTimers();
      const { run, room } = fixture();
      const submit = vi.mocked(room.submit).mockResolvedValue({
        data: { intent: 'search', searchResults: [] },
      });
      await run({ action: 'search', query: 'night' });
      const later = run(
        { action: 'search', query: 'night train' },
        Date.now() + (change === 'expiry' ? 900 : 15_000),
      );
      await vi.advanceTimersByTimeAsync(100);
      if (change === 'room') room.id = 'other';
      if (change === 'source') room.sources = ['soundcloud'];
      await vi.runAllTimersAsync();
      expect(await later).toHaveProperty('error');
      expect(submit).toHaveBeenCalledOnce();
    },
  );

  it('searches one enabled provider and queues only a current selection with verified metadata', async () => {
    const { run, room } = fixture();
    const submit = vi.mocked(room.submit);
    submit.mockResolvedValueOnce({
      data: { intent: 'search', searchResults: [track] },
    });
    expect(await run({ action: 'status' })).toEqual({
      room: 'Friends',
      sources: ['youtube', 'soundcloud'],
    });
    const reply = await run({
      action: 'search',
      provider: 'soundcloud',
      query: '  Night train  ',
    });
    expect(submit).toHaveBeenCalledExactlyOnceWith(
      {
        intent: 'search',
        provider: 'soundcloud',
        prompt: 'Night train',
      },
      'search',
    );
    if (!('items' in reply)) throw new Error('Expected results');
    const item = reply.items[0];
    expect(item).toMatchObject({
      title: track.title,
      publisher: track.publisher,
      duration: '3:15',
      source: track.source,
      url: track.providerUrl,
      warning: expect.stringContaining('Region'),
    });
    expect(await run({ action: 'item', id: item.id })).toEqual(reply);
    submit.mockResolvedValueOnce({
      data: {
        intent: 'addPlaylistItem',
        addPlaylistItem: { playlistItem, outcome: 'added' },
      },
    });
    expect(await run({ action: 'add', value: item.id })).toEqual({
      message: 'Added Night train to Friends',
    });
    expect(submit).toHaveBeenLastCalledWith(
      {
        intent: 'addPlaylistItem',
        playlistItem: {
          sourceType: 'soundcloud',
          sourceId: track.id,
          title: track.title,
          publisher: track.publisher,
          duration: 195,
          providerUrl: track.providerUrl,
          thumbnailUrl: track.thumbnailUrl,
        },
      },
      'add',
    );
    expect(await run({ action: 'add', value: item.id })).toHaveProperty(
      'error',
    );
    expect(submit).toHaveBeenCalledTimes(2);
  });

  it('rejects short queries, invalid links, disabled sources and unauthorized mutations locally', async () => {
    const { run, room } = fixture();
    room.sources = ['youtube'];
    const commands: DesktopLauncherCommand[] = [
      { action: 'search', query: 'ab' },
      { action: 'search', query: 'artist', provider: 'soundcloud' },
      { action: 'add', value: 'https://soundcloud.com/artist/track' },
      { action: 'add', value: 'https://youtu.be.invalid/dQw4w9WgXcQ' },
      { action: 'add', value: 'https://user@youtu.be/dQw4w9WgXcQ' },
      { action: 'add', value: 'file://youtu.be/dQw4w9WgXcQ' },
      { action: 'add', value: '{"intent":"skip"}' },
    ];
    for (const command of commands)
      expect(await run(command)).toHaveProperty('error');
    room.canAdd = false;
    expect(
      await run({ action: 'add', value: 'https://youtu.be/dQw4w9WgXcQ' }),
    ).toHaveProperty('error');
    room.canSkip = false;
    expect(await run({ action: 'skip' })).toHaveProperty('error');
    room.canSkip = true;
    room.hasItem = false;
    expect(await run({ action: 'skip' })).toHaveProperty('error');
    room.hasItem = true;
    room.isSkipping = true;
    expect(await run({ action: 'skip' })).toHaveProperty('error');
    expect(room.submit).not.toHaveBeenCalled();
  });

  it('will not submit a late skip or queue a link after the caller timed out', async () => {
    const { run, room } = fixture();
    const now = vi.spyOn(Date, 'now').mockReturnValue(1000);
    expect(await run({ action: 'skip' }, 1000)).toHaveProperty('error');
    expect(room.submit).not.toHaveBeenCalled();
    vi.mocked(room.submit).mockImplementation(async () => {
      now.mockReturnValue(2000);
      return { data: { intent: 'providerItem', item: track } };
    });
    const reply = await run(
      {
        action: 'add',
        value: 'https://soundcloud.com/artist/night-train',
      },
      1500,
    );
    expect(reply).toHaveProperty('error');
    expect(room.submit).toHaveBeenCalledOnce();
  });

  it.each(['room', 'provider', 'permission'])(
    'rechecks the %s after link lookup before adding',
    async (change) => {
      const { run, room } = fixture();
      vi.mocked(room.submit).mockImplementation(async () => {
        if (change === 'room') room.id = 'elsewhere';
        if (change === 'permission') room.canAdd = false;
        if (change === 'provider') room.sources = ['youtube'];
        return { data: { intent: 'providerItem', item: track } };
      });
      const reply = await run({
        action: 'add',
        value: 'https://soundcloud.com/artist/night-train?tracking=1',
      });
      expect(reply).toHaveProperty('error');
      expect(room.submit).toHaveBeenCalledExactlyOnceWith(
        {
          intent: 'providerItem',
          provider: 'soundcloud',
          providerUrl: track.providerUrl,
        },
        'add',
      );
    },
  );

  it('does not carry selections to a different player or a disabled source', async () => {
    const { run, room } = fixture();
    room.sources = ['soundcloud'];
    vi.mocked(room.submit).mockResolvedValue({
      data: { intent: 'search', searchResults: [track] },
    });
    const reply = await run({ action: 'search', query: 'train' });
    expect(room.submit).toHaveBeenCalledExactlyOnceWith(
      {
        intent: 'search',
        provider: 'soundcloud',
        prompt: 'train',
      },
      'search',
    );
    if (!('items' in reply)) throw new Error('Expected results');
    const value = reply.items[0].id;
    expect(await fixture().run({ action: 'add', value })).toHaveProperty(
      'error',
    );
    room.sources = ['youtube'];
    expect(await run({ action: 'add', value })).toHaveProperty('error');
    room.id = 'elsewhere';
    expect(await run({ action: 'skip' })).toHaveProperty('error');
    expect(room.submit).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['duplicate_voted', 'Already queued, vote added'],
    ['duplicate_already_voted', 'Already queued, vote already counted'],
  ] as const)(
    'reports %s after a direct link add',
    async (outcome, message) => {
      const { run, room } = fixture();
      const submit = vi.mocked(room.submit);
      submit.mockResolvedValueOnce({
        data: {
          intent: 'providerItem',
          item: { ...track, source: 'youtube', id: 'dQw4w9WgXcQ' },
        },
      });
      submit.mockResolvedValueOnce({
        data: {
          intent: 'addPlaylistItem',
          addPlaylistItem: { playlistItem, outcome },
        },
      });
      expect(
        await run({ action: 'add', value: 'https://youtu.be/dQw4w9WgXcQ' }),
      ).toEqual({ message });
      expect(submit).toHaveBeenNthCalledWith(
        1,
        {
          intent: 'providerItem',
          provider: 'youtube',
          sourceId: 'dQw4w9WgXcQ',
        },
        'add',
      );
      expect(submit).toHaveBeenCalledTimes(2);
    },
  );

  it.each([
    ['skipped', 'Skipped in Friends'],
    ['voted', 'Skip vote added (2/3)'],
    ['alreadyVoted', 'Skip vote already counted (2/3)'],
  ])(
    'reports %s without sending a second skip while the first is pending',
    async (flag, message) => {
      const { room, run } = fixture();
      vi.mocked(room.submit).mockResolvedValue({
        data: {
          intent: 'skip',
          skip: {
            action: 'skip',
            voted: false,
            skipped: false,
            alreadyVoted: false,
            nextPlaylistItem: null,
            playback: {
              currentPlaylistItem: null,
              isPlaying: false,
              positionMs: 0,
              serverTimeMs: 1,
              updatedAt: '2026-01-01T00:00:00Z',
            },
            [flag]: true,
            currentVotes: 2,
            requiredVotes: 3,
          },
        },
      });
      const first = run({ action: 'skip' });
      expect(await run({ action: 'skip' })).toHaveProperty('error');
      expect(await first).toEqual({ message });
      expect(room.submit).toHaveBeenCalledExactlyOnceWith(
        { intent: 'skip' },
        'skip',
      );
    },
  );

  it('forwards room action errors and recovers from a rejected request', async () => {
    const { run, room } = fixture();
    const submit = vi.mocked(room.submit);
    submit.mockRejectedValueOnce(new Error('offline'));
    expect(await run({ action: 'skip' })).toHaveProperty('error');
    submit.mockResolvedValueOnce({
      data: { intent: 'skip', error: 'Rejoin the room.' },
    });
    expect(await run({ action: 'skip' })).toEqual({
      error: 'Rejoin the room.',
    });
  });
});
