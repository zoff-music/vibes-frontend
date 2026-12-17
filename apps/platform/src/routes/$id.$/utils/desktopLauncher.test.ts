import type { DesktopLauncherCommand, ProviderItem } from '@vibes/models';
import { describe, expect, it, vi } from 'vitest';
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
        addPlaylistItem: { outcome: 'added' },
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
  ])('reports %s after a direct link add', async (outcome, message) => {
    const { run, room } = fixture();
    const submit = vi.mocked(room.submit);
    submit.mockResolvedValueOnce({
      data: {
        intent: 'providerItem',
        item: { ...track, source: 'youtube', id: 'dQw4w9WgXcQ' },
      },
    });
    submit.mockResolvedValueOnce({
      data: { intent: 'addPlaylistItem', addPlaylistItem: { outcome } },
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
  });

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
          skip: { [flag]: true, currentVotes: 2, requiredVotes: 3 },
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

  it('forwards room action errors and recovers from a rejected fetcher', async () => {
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
