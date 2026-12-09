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
