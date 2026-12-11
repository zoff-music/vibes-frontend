import { beforeEach, describe, expect, it } from 'vitest';
import { useRoomLibraryStore } from './roomLibraryStore';

const room = { id: 'room-one', name: 'Room One', roomType: 'MUSIC' as const };
beforeEach(() => useRoomLibraryStore.setState({ rooms: [] }));

describe('room library', () => {
  it('retains all visited rooms and moves revisits to the front without duplicates', () => {
    for (let index = 0; index < 20; index++)
      useRoomLibraryStore
        .getState()
        .remember({ ...room, id: String(index) }, false);
    useRoomLibraryStore
      .getState()
      .remember({ ...room, id: '3', name: 'Renamed' }, false);
    expect(useRoomLibraryStore.getState().rooms).toHaveLength(20);
    expect(useRoomLibraryStore.getState().rooms[0]).toMatchObject({
      id: '3',
      name: 'Renamed',
    });
  });
  it('preserves favourites while updating confirmed admin access', () => {
    const { remember, toggleFavourite } = useRoomLibraryStore.getState();
    remember(room, true);
    toggleFavourite(room);
    remember(room, false);
    expect(useRoomLibraryStore.getState().rooms[0]).toMatchObject({
      admin: false,
      favourite: true,
    });
    toggleFavourite(room);
    expect(useRoomLibraryStore.getState().rooms[0]?.favourite).toBe(false);
  });
  it('stores only library fields even when given a full discovery row', () => {
    const entry = {
      ...room,
      currentPlaylistItem: { title: 'Old song' },
      listenerCount: 12,
    };
    const { toggleFavourite, remember } = useRoomLibraryStore.getState();
    toggleFavourite(entry);
    expect(useRoomLibraryStore.getState().rooms[0]).toEqual({
      ...room,
      visitedAt: 0,
      admin: false,
      favourite: true,
    });
    remember(entry, true);
    expect(useRoomLibraryStore.getState().rooms[0]).toEqual({
      ...room,
      visitedAt: expect.any(Number),
      admin: true,
      favourite: true,
    });
  });
  it('does not treat favouriting as visiting or gaining admin access', () => {
    useRoomLibraryStore.getState().toggleFavourite(room);
    expect(useRoomLibraryStore.getState().rooms[0]).toMatchObject({
      visitedAt: 0,
      admin: false,
      favourite: true,
    });
    useRoomLibraryStore.getState().forget(room.id);
    expect(useRoomLibraryStore.getState().rooms).toEqual([]);
  });
});
