import type { Providers, RoomV2 } from '@vibes/models';
import { getProviderDisplayName } from '../../../shared/presentation';
import { FormRow, FormSection, Segmented, Switch } from './controls';

type RoomToggle =
  | 'skipAllowed'
  | 'democraticSkip'
  | 'removeOnPlay'
  | 'onlyAdminAddPlaylistItems'
  | 'allowDuplicates'
  | 'public';

interface RoomPreferencesProps {
  room: RoomV2;
  providers: Providers;
  isAdmin: boolean;
  locked: boolean;
  hasPendingPassword?: boolean;
  onModeChange: (mode: RoomV2['mode']) => void;
  onSettingChange: (setting: RoomToggle, value: boolean) => void;
  onSourcesChange: (sources: Providers) => void;
  onPlaylistImportChange?: (enabled: boolean) => void;
}

export function RoomPreferences({
  room,
  providers,
  isAdmin,
  locked,
  hasPendingPassword = false,
  onModeChange,
  onSettingChange,
  onSourcesChange,
  onPlaylistImportChange,
}: RoomPreferencesProps) {
  const watch = room.roomType === 'WATCH';
  const items = watch ? 'videos' : 'songs';
  const sources = providers.filter((source) => !watch || source === 'youtube');
  const enabledSources = room.settings.enabledSources.filter(
    (source) => !watch || source === 'youtube',
  );
  let publicDescription = 'List this room in Discover so anyone can find it.';
  if (room.flagged) {
    publicDescription =
      'This room was flagged for its name or content and cannot be public.';
  } else if (!room.hasPassword) {
    publicDescription = 'Set an admin password before making the room public.';
  } else if (!isAdmin) {
    publicDescription = 'Log in as admin to change visibility.';
  }

  const toggleSource = (source: Providers[number], enabled: boolean) => {
    onSourcesChange(
      enabled
        ? [...enabledSources, source]
        : enabledSources.filter((value) => value !== source),
    );
  };

  return (
    <>
      <FormSection
        title="Playback"
        footer={
          room.mode === 'host'
            ? 'In Host mode, the host’s player leads and the host and admins decide skips.'
            : `In Server mode, Zoff keeps ${items} playing for everyone around the clock.`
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
            onChange={onModeChange}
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
            onChange={(checked) => onSettingChange('skipAllowed', !checked)}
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
            onChange={(democraticSkip) =>
              onSettingChange('democraticSkip', democraticSkip)
            }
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
            onChange={(removeOnPlay) =>
              onSettingChange('removeOnPlay', removeOnPlay)
            }
          />
        </FormRow>
      </FormSection>

      <FormSection title="Queue">
        <FormRow
          id="setting-room-only-admin-add"
          label="Only admins can add"
          description={
            !room.hasPassword && !hasPendingPassword
              ? 'Needs an admin password first.'
              : `Listeners can vote but can’t add ${items}.`
          }
        >
          <Switch
            label="Only admins can add"
            disabled={locked || (!room.hasPassword && !hasPendingPassword)}
            checked={room.settings.onlyAdminAddPlaylistItems ?? false}
            onChange={(onlyAdminAddPlaylistItems) =>
              onSettingChange(
                'onlyAdminAddPlaylistItems',
                onlyAdminAddPlaylistItems,
              )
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
            onChange={(allowDuplicates) =>
              onSettingChange('allowDuplicates', allowDuplicates)
            }
          />
        </FormRow>
        {onPlaylistImportChange && (
          <FormRow
            id="setting-room-playlist-import"
            label="Playlist import"
            description="Paste a playlist link to queue all of it."
          >
            <Switch
              label="Playlist import"
              disabled={locked}
              checked={room.settings.playlistImport}
              onChange={onPlaylistImportChange}
            />
          </FormRow>
        )}
        {sources.map((source, index) => {
          const enabled = enabledSources.includes(source);
          const last = enabled && enabledSources.length === 1;
          return (
            <FormRow
              key={source}
              {...(index === 0 && { id: 'setting-room-sources' })}
              label={getProviderDisplayName(source)}
              description={
                last
                  ? 'A room needs at least one source.'
                  : `Allow ${items} from ${getProviderDisplayName(source)}.`
              }
            >
              <Switch
                label={`Allow ${getProviderDisplayName(source)}`}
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
            disabled={
              locked || !room.hasPassword || !isAdmin || Boolean(room.flagged)
            }
            checked={room.settings.public}
            onChange={(checked) => onSettingChange('public', checked)}
          />
        </FormRow>
      </FormSection>
    </>
  );
}
