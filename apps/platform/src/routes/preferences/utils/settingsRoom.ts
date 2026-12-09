import type { Providers, RoomV2 } from '@vibes/models';

export interface PreferencesLoaderData {
  /** The room shown in the room tab (`?tab=room&room=<id>`). */
  room: RoomV2 | null;
  providers: Providers;
}

export function settingsRoomId(url: string) {
  const search = new URL(url).searchParams;
  return search.get('tab') === 'room' ? search.get('room') : null;
}

export function roomProviders(room: RoomV2, providers: Providers | null) {
  return (providers ?? []).filter(
    (provider) => room.roomType === 'MUSIC' || provider === 'youtube',
  );
}
