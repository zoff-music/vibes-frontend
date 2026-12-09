import { useFetcher } from '@kasperrt/smolter/preact';
import type { Providers, RoomV2 } from '@vibes/models';
import { showToast, useRoomStore } from '@vibes/shared';
import { useEffect, useState } from 'preact/compat';
import { DesktopRoomSettings } from '../../$id.$/components/DesktopRoomSettingsPage';
import type { RoomActionData } from '../../$id.$/utils/actions/clientAction';

interface PreferencesRoomSettingsProps {
  room: RoomV2;
  providers: Providers;
}

/**
 * The room tab when Settings is open outside the room (the room plays in the
 * mini player or the floating window). It logs in as admin on its own; the
 * page's loader refreshes the room after every change.
 */
export function PreferencesRoomSettings({
  room,
  providers,
}: PreferencesRoomSettingsProps) {
  const adminFetcher = useFetcher<RoomActionData>();
  const [adminPassword, setAdminPassword] = useState('');
  const isAdmin = Boolean(room.hasPassword && room.isAdmin);
  const result = adminFetcher.data;

  useEffect(() => {
    if (adminFetcher.state !== 'idle' || result?.intent !== 'joinRoom') return;
    if (result.error || !result.session) return;
    const { session } = result;
    if (session.room.id !== room.id) return;

    // Keep the mounted room (mini player) in step with the new admin session.
    const store = useRoomStore.getState();
    if (store.room?.id === room.id) {
      store.setSession(
        session.sessionId || session.userId,
        session.isAdmin,
        session.nickname ?? undefined,
      );
      store.setRoom(session.room);
    }
    setAdminPassword('');
    showToast(
      room.hasPassword
        ? 'Logged in as admin!'
        : 'Password set and admin granted!',
      'success',
    );
  }, [adminFetcher.state, result, room.id, room.hasPassword]);

  return (
    <DesktopRoomSettings
      room={room}
      isAdmin={isAdmin}
      providers={providers}
      adminError={result?.intent === 'joinRoom' ? (result.error ?? null) : null}
      adminPassword={adminPassword}
      focusAdminLogin={false}
      isAuthenticating={adminFetcher.state !== 'idle'}
      onAdminPasswordChange={setAdminPassword}
      onJoinAdmin={() => {
        if (!adminPassword) return;
        adminFetcher.submit(
          { intent: 'joinRoom', password: adminPassword },
          {
            action: `/${encodeURIComponent(room.id)}`,
            encType: 'application/json',
            method: 'post',
          },
        );
      }}
    />
  );
}
