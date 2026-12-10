import { useFetcher } from '@kasperrt/smolter/preact';
import type {
  Providers,
  RoomSettingsV2,
  RoomUpdateV2,
  RoomV2,
  SourceType,
} from '@vibes/models';
import { classNames, useRoomStore } from '@vibes/shared';
import { CheckIcon } from '@vibes/ui/web';
import { useCallback, useEffect } from 'preact/compat';
import {
  FormRow,
  FormSection,
  PushButton,
  Segmented,
  Switch,
  textField,
} from '../../../components/desktop/controls';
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

const sourceNames: Record<SourceType, string> = {
  youtube: 'YouTube',
  soundcloud: 'SoundCloud',
};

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
  const locked = room.hasPassword && !isAdmin;
  const watch = room.roomType === 'WATCH';
  const items = watch ? 'videos' : 'songs';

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

  let publicDescription = 'List this room in Discover so anyone can find it.';
  if (room.flagged) {
    publicDescription =
      'This room was flagged for its name or content and cannot be public.';
  } else if (!room.hasPassword) {
    publicDescription = 'Set an admin password before making the room public.';
  } else if (!isAdmin) {
    publicDescription = 'Log in as admin to change visibility.';
  }

  const toggleSource = (source: SourceType, enabled: boolean) => {
    const sources = room.settings.enabledSources;
    update({
      enabledSources: enabled
        ? [...sources, source]
        : sources.filter((value) => value !== source),
    });
  };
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
            onJoinAdmin();
          }}
        >
          <div className="flex items-center gap-2">
            <input
              ref={adminPasswordRef}
              type="password"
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
              disabled={isAuthenticating || !adminPassword}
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
      <FormSection
        title="Playback"
        footer={
          room.mode === 'host'
            ? 'Host mode: the host’s player leads, and the host and admins decide skips.'
            : `Server mode: Zoff keeps ${items} playing for everyone, around the clock.`
        }
      >
        <FormRow id="setting-room-mode" label="Mode">
          <Segmented
            label="Room mode"
            disabled={locked}
            value={room.mode}
            options={[
              ['server', 'Server'],
              ['host', 'Host'],
            ]}
            onChange={(mode) => updateRoom({ mode })}
          />
        </FormRow>
        <FormRow
          id="setting-room-skip-allowed"
          label="Only admins can skip"
          description={`Listeners can’t skip ${items}.`}
        >
          <Switch
            label="Only admins can skip"
            disabled={locked}
            checked={!room.settings.skipAllowed}
            onChange={(checked) => update({ skipAllowed: !checked })}
          />
        </FormRow>
        <FormRow
          id="setting-room-democratic-skip"
          label="Vote to skip"
          description={
            room.mode === 'host'
              ? 'The host decides skips in host mode.'
              : 'Skipping needs votes from listeners.'
          }
        >
          <Switch
            label="Vote to skip"
            disabled={locked || room.mode === 'host'}
            checked={room.settings.democraticSkip}
            onChange={(democraticSkip) => update({ democraticSkip })}
          />
        </FormRow>
        <FormRow
          id="setting-room-remove-on-play"
          label="Remove after playing"
          description={`Played ${items} leave the queue.`}
        >
          <Switch
            label="Remove after playing"
            disabled={locked}
            checked={room.settings.removeOnPlay}
            onChange={(removeOnPlay) => update({ removeOnPlay })}
          />
        </FormRow>
      </FormSection>

      <FormSection title="Queue">
        <FormRow
          id="setting-room-only-admin-add"
          label="Only admins can add"
          description={
            !room.hasPassword && !adminPassword
              ? 'Needs an admin password first.'
              : `Listeners can vote but can’t add ${items}.`
          }
        >
          <Switch
            label="Only admins can add"
            disabled={locked || (!room.hasPassword && !adminPassword)}
            checked={room.settings.onlyAdminAddPlaylistItems ?? false}
            onChange={(onlyAdminAddPlaylistItems) =>
              update({ onlyAdminAddPlaylistItems })
            }
          />
        </FormRow>
        <FormRow
          id="setting-room-allow-duplicates"
          label="Allow duplicates"
          description={`The same ${watch ? 'video' : 'song'} can be queued more than once.`}
        >
          <Switch
            label="Allow duplicates"
            disabled={locked}
            checked={room.settings.allowDuplicates}
            onChange={(allowDuplicates) => update({ allowDuplicates })}
          />
        </FormRow>
        <FormRow
          id="setting-room-playlist-import"
          label="Playlist import"
          description="Paste a playlist link to queue all of it."
        >
          <Switch
            label="Playlist import"
            disabled={locked}
            checked={room.settings.playlistImport}
            onChange={(playlistImport) => update({ playlistImport })}
          />
        </FormRow>
        {providers.map((source, index) => {
          const enabled = room.settings.enabledSources.includes(source);
          const last = enabled && room.settings.enabledSources.length === 1;
          return (
            <FormRow
              key={source}
              {...(index === 0 && { id: 'setting-room-sources' })}
              label={sourceNames[source]}
              description={
                last
                  ? 'A room needs at least one source.'
                  : `Allow ${items} from ${sourceNames[source]}.`
              }
            >
              <Switch
                label={`Allow ${sourceNames[source]}`}
                disabled={locked || last}
                checked={enabled}
                onChange={(checked) => toggleSource(source, checked)}
              />
            </FormRow>
          );
        })}
      </FormSection>

      <FormSection title="Visibility">
        <FormRow
          id="setting-room-public"
          label="Public"
          description={publicDescription}
        >
          <Switch
            label="Public room"
            disabled={!room.hasPassword || !isAdmin || Boolean(room.flagged)}
            checked={room.settings.public}
            onChange={(checked) => update({ public: checked })}
          />
        </FormRow>
      </FormSection>

      {isAdmin && adminSection}
    </>
  );
}
