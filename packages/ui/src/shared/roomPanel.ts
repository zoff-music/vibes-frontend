export type RoomPanel =
  | ''
  | 'add'
  | 'settings'
  | 'settings/device'
  | 'remote'
  | 'chat'
  | 'people'
  | 'share'
  | 'share/embed'
  | 'cast';

export function parseRoomPanel(value = ''): RoomPanel | null {
  if (value.startsWith('chat/')) value = value.slice(5);
  else if (value.startsWith('people/')) value = value.slice(7);
  if (
    value === '' ||
    value === 'add' ||
    value === 'settings' ||
    value === 'settings/device' ||
    value === 'remote' ||
    value === 'chat' ||
    value === 'people' ||
    value === 'share' ||
    value === 'share/embed' ||
    value === 'cast'
  )
    return value;

  return null;
}
