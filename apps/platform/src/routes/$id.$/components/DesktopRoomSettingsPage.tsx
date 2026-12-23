import { useFetcher } from '@kasperrt/smolter/preact';
import type {
  Providers,
  RoomSettingsV2,
  RoomUpdateV2,
  RoomV2,
} from '@vibes/models';
import { classNames, useRoomStore } from '@vibes/shared';
import {
  CheckIcon,
  FormRow,
  FormSection,
  PushButton,
  RoomPreferences,
  textField,
} from '@vibes/ui/web';
import { useCallback, useEffect } from 'preact/compat';
import { useAdminLoginFocus } from '../../../hooks/useAdminLoginFocus';
import type { RoomActionData } from '../utils/actions/clientAction';

interface DesktopRoomSettingsProps {
  room: RoomV2;
  isAdmin: boolean;
  providers: Providers;
  adminError: string | null;
  adminPassword: string;
  focusAdminLogin: boolean;
  isAuthenticating: boolean;
  onAdminPasswordChange: (value: string) => void;
  onJoinAdmin: () => void;
}

/** The room tab in Settings: this room's settings, grouped like System Settings. */
export function DesktopRoomSettings({
  room,
  isAdmin,
  providers,
  adminError,
  adminPassword,
  focusAdminLogin,
  isAuthenticating,
  onAdminPasswordChange,
  onJoinAdmin,
}: DesktopRoomSettingsProps) {
  const fetcher = useFetcher<RoomActionData>();
  const setRoom = useRoomStore((state) => state.setRoom);
  const adminPasswordRef = useAdminLoginFocus(focusAdminLogin);
  const canSubmitPassword = !isAuthenticating && Boolean(adminPassword);
  const locked = room.hasPassword && !isAdmin;

  const updateRoom = useCallback(
    (update: RoomUpdateV2) => {
      fetcher.submit(
        { intent: 'updateRoom', room: update },
        {
          action: `/${encodeURIComponent(room.id)}`,
          encType: 'application/json',
          method: 'post',
        },
      );
    },
    [fetcher, room.id],
  );

  const update = useCallback(
    (patch: Partial<RoomSettingsV2>) =>
      updateRoom({ settings: { ...room.settings, ...patch } }),
    [room.settings, updateRoom],
  );

  useEffect(() => {
    if (
      fetcher.state === 'idle' &&
      fetcher.data?.intent === 'updateRoom' &&
      fetcher.data.room &&
      // Settings can show a room other than the one in the room store.
      useRoomStore.getState().room?.id === fetcher.data.room.id
    ) {
      setRoom(fetcher.data.room);
    }
  }, [fetcher.data, fetcher.state, setRoom]);

  // Mirrors the web menu: "Admins only add" needs a password to mean anything.
  useEffect(() => {
    if (
      !room.hasPassword &&
      !adminPassword &&
      room.settings.onlyAdminAddPlaylistItems
    ) {
      update({ onlyAdminAddPlaylistItems: false });
    }
  }, [adminPassword, room.hasPassword, room.settings, update]);

  const saving = fetcher.state !== 'idle';

  const adminSection = (
    <FormSection
      id="setting-room-admin"
      title={
        isAdmin ? 'Admin' : locked ? 'Unlock room settings' : 'Claim this room'
      }
      footer={
        isAdmin
          ? 'Admin sessions are remembered on this device until the room’s password changes.'
          : room.hasPassword
            ? 'Enter the room’s admin password to change settings and manage the queue.'
            : 'Set a password to claim this room. Anyone with it can manage the room.'
      }
    >
      {isAdmin && (
        <FormRow label="You’re an admin of this room">
          <CheckIcon className="text-secondary size-4" />
        </FormRow>
      )}
      {!isAdmin && (
        <form
          className="flex flex-col gap-2 px-3 py-3"
          onSubmit={(event) => {
            event.preventDefault();
            if (canSubmitPassword) onJoinAdmin();
          }}
        >
          <div className="flex items-center gap-2">
            <input
              ref={adminPasswordRef}
              type="password"
              aria-invalid={Boolean(adminError)}
              enterKeyHint="go"
              autoComplete={
                room.hasPassword ? 'current-password' : 'new-password'
              }
              aria-label={
                room.hasPassword ? 'Admin password' : 'New admin password'
              }
              placeholder={
                room.hasPassword ? 'Admin password' : 'New admin password'
              }
              value={adminPassword}
              onInput={(event) =>
                onAdminPasswordChange(event.currentTarget.value)
              }
              className={textField}
            />
            <PushButton
              type="submit"
              variant="primary"
              disabled={!canSubmitPassword}
            >
              {isAuthenticating && 'Checking…'}
              {!isAuthenticating &&
                (room.hasPassword ? 'Log In' : 'Set Password')}
            </PushButton>
          </div>
          {adminError && (
            <p role="alert" className="text-error text-xs">
              {adminError}
            </p>
          )}
        </form>
      )}
    </FormSection>
  );

  return (
    <>
      {!isAdmin && adminSection}
      {/* Floats over the form so saving never shifts the settings. */}
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none sticky top-0 z-10 -mt-4 h-0"
      >
        <span
          className={classNames(
            'border-theme bg-theme-surface text-theme-muted absolute top-0 right-1 inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-caption shadow-sm transition-opacity duration-150',
            saving ? 'opacity-100' : 'opacity-0',
          )}
        >
          <span className="border-theme border-t-primary size-2.5 animate-spin rounded-full border" />
          Saving…
        </span>
      </div>
      <RoomPreferences
        room={room}
        providers={providers}
        isAdmin={isAdmin}
        locked={locked}
        hasPendingPassword={Boolean(adminPassword)}
        onModeChange={(mode) => updateRoom({ mode })}
        onSettingChange={(setting, value) => update({ [setting]: value })}
        onSourcesChange={(enabledSources) => update({ enabledSources })}
        onPlaylistImportChange={(playlistImport) => update({ playlistImport })}
      />

      {isAdmin && adminSection}
    </>
  );
}
