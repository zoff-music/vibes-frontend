import type { RoomType } from '@vibes/models';

// Room-type artwork tones: Zoff pink for music, Zoff cyan for watch rooms.
export function roomTone(roomType: RoomType) {
  return roomType === 'WATCH'
    ? 'bg-cyan-500/15 text-cyan-800 dark:text-secondary'
    : 'bg-pink-500/15 text-pink-700 dark:text-primary-light';
}

export function roomToneText(roomType: RoomType) {
  return roomType === 'WATCH'
    ? 'text-cyan-800 dark:text-secondary'
    : 'text-pink-700 dark:text-primary-light';
}
