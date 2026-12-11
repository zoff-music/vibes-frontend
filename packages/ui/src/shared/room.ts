import type { RoomType } from '@vibes/models';

export function getRoomLabels(roomType: RoomType) {
  const watch = roomType === 'WATCH';

  return {
    item: watch ? 'video' : 'song',
    items: watch ? 'videos' : 'songs',
    participant: watch ? 'watcher' : 'listener',
    participants: watch ? 'watchers' : 'listeners',
    activity: watch ? 'watching' : 'listening',
    add: watch ? 'Add video' : 'Add song',
    presentation: watch ? 'Cinema mode' : 'Party mode',
  };
}

export function formatRoomQueueCount(roomType: RoomType, count: number) {
  const labels = getRoomLabels(roomType);
  return `${count} ${count === 1 ? labels.item : labels.items}`;
}

// Keep search results and saved lists in their original order. On Discover,
// promote up to three active rooms without listing them a second time.
export function splitRoomSections<Room extends { listenerCount?: number }>(
  rooms: readonly Room[],
  featureLive: boolean,
) {
  const featured: Room[] = [];
  const remaining: Room[] = [];
  for (const room of rooms) {
    if (featureLive && featured.length < 3 && (room.listenerCount ?? 0) > 0) {
      featured.push(room);
    } else {
      remaining.push(room);
    }
  }
  return { featured, remaining };
}
