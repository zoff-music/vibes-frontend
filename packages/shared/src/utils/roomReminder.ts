import { browserStorage } from './browserStorage';

const STORAGE_KEY = 'zoff:room-reminder';

export function readRoomReminder() {
  return browserStorage.getItem(STORAGE_KEY);
}

export function rememberRoom(roomId: string) {
  browserStorage.setItem(STORAGE_KEY, roomId);
}

export function clearRoomReminder(roomId: string) {
  if (readRoomReminder() !== roomId) return;

  browserStorage.removeItem(STORAGE_KEY);
}
