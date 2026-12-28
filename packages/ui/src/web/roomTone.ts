import type { RoomType } from '@vibes/models';
import { classNames } from '@vibes/shared';

// Room-type artwork tones: Zoff pink for music, Zoff cyan for watch rooms.
export function roomTone(roomType: RoomType) {
  return classNames(
    roomType === 'WATCH' && 'bg-cyan-500/15 text-cyan-800 dark:text-secondary',
    roomType !== 'WATCH' &&
      'bg-pink-500/15 text-pink-800 dark:text-primary-light',
  );
}

export function roomToneText(roomType: RoomType) {
  return classNames(
    roomType === 'WATCH' && 'text-cyan-800 dark:text-secondary',
    roomType !== 'WATCH' && 'text-pink-700 dark:text-primary-light',
  );
}
