import type { Providers, RoomV2 } from '@vibes/models';
import { showToast, useRoomStore } from '@vibes/shared';
import { RoomSettings } from '@vibes/ui/web/room/RoomSettings';
import { useEffect, useState } from 'preact/compat';
import { useRoomCommand } from '../hooks/useRoomCommand';

interface PreferencesRoomSettingsProps {
  room: RoomV2;
  providers: Providers;
}

/**
 * The room tab when Settings is open outside the room (the room plays in the
 * mini player or the floating window). It logs in as admin on its own; the
 * latest reply updates the settings even in a separate floating window.
 */
export function PreferencesRoomSettings({
  room,
  providers,
}: PreferencesRoomSettingsProps) {
  const settingsCommand = useRoomCommand(room.id);
  const adminCommand = useRoomCommand(room.id);
  const [adminPassword, setAdminPassword] = useState('');
  const current =
    settingsCommand.data?.room ?? adminCommand.data?.session?.room ?? room;
  const isAdmin = Boolean(current.hasPassword && current.isAdmin);
  const result = adminCommand.data;

  useEffect(() => {
    if (adminCommand.pending || result?.intent !== 'joinRoom') return;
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
  }, [adminCommand.pending, result, room.id, room.hasPassword]);

  return (
    <RoomSettings
      command={settingsCommand}
      room={current}
      isAdmin={isAdmin}
      providers={providers}
      adminError={result?.intent === 'joinRoom' ? (result.error ?? null) : null}
      adminPassword={adminPassword}
      focusAdminLogin={false}
      isAuthenticating={adminCommand.pending}
      onAdminPasswordChange={setAdminPassword}
      onJoinAdmin={() => {
        if (!adminPassword) return;
        adminCommand.run({ intent: 'joinRoom', password: adminPassword });
      }}
    />
  );
}
