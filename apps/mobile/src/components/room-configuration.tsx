import type {
  Providers,
  RoomSettingsV2,
  RoomType,
  SourceType,
} from '@vibes/models';
import { classNames } from '@vibes/shared';
import {
  NativeProviderMark,
  NativePressable as Pressable,
} from '@vibes/ui/native';
import { getProviderDisplayName, getRoomLabels } from '@vibes/ui/shared';
import { Text, View } from 'react-native';

import { Card, Copy } from '@/components/native';
import { SettingsSwitch } from '@/components/settings-switch';
import { useThemePreference } from '@/providers/theme-provider';

interface RoomConfigurationProps {
  roomType: RoomType;
  disabled?: boolean;
  flagged?: boolean;
  hasPassword: boolean;
  mode: 'host' | 'server';
  onModeChange: (mode: 'host' | 'server') => void;
  onSettingsChange: (settings: RoomSettingsV2) => void;
  providers: Providers;
  settings: RoomSettingsV2;
}

export function RoomConfiguration({
  roomType,
  disabled = false,
  flagged = false,
  hasPassword,
  mode,
  onModeChange,
  onSettingsChange,
  providers,
  settings,
}: RoomConfigurationProps) {
  const [{ resolvedScheme }] = useThemePreference();
  const labels = getRoomLabels(roomType);
  const availableProviders = providers.filter(
    (provider) => roomType !== 'WATCH' || provider === 'youtube',
  );

  const updateSetting = <Key extends keyof RoomSettingsV2>(
    key: Key,
    value: RoomSettingsV2[Key],
  ) => onSettingsChange({ ...settings, [key]: value });

  const toggleProvider = (provider: SourceType, enabled: boolean) => {
    let enabledSources = settings.enabledSources.filter(
      (source) => source !== provider,
    );

    if (enabled) {
      enabledSources = [...enabledSources, provider];
    }

    updateSetting('enabledSources', enabledSources);
  };

  let publicDescription = 'Requires an admin password.';

  if (hasPassword) {
    publicDescription = 'Let anyone find this room in Browse.';
  }

  if (flagged) {
    publicDescription =
      "This list has been marked for profanity and won't be possible to mark public";
  }

  return (
    <View className="gap-4">
      <View className="gap-2">
        <Copy muted>ROOM MODE</Copy>
        <View className="border-mobile-border bg-mobile-card dark:border-mobile-dark-border dark:bg-mobile-dark-card gap-3 rounded-3xl border p-4">
          <View className="border-mobile-border bg-mobile-surface/80 dark:border-mobile-dark-border dark:bg-mobile-dark-background/80 flex-row gap-1 rounded-full border p-1">
            <ModeButton
              active={mode === 'server'}
              disabled={disabled}
              label="Server mode"
              mode="server"
              onPress={() => onModeChange('server')}
            />
            <ModeButton
              active={mode === 'host'}
              disabled={disabled}
              label="Host mode"
              mode="host"
              onPress={() => onModeChange('host')}
            />
          </View>
          <Copy muted>
            {mode === 'host'
              ? 'Host mode: one host controls playback, pause, and seeking.'
              : `Server mode: Zoff keeps ${labels.items} playing automatically around the clock.`}
          </Copy>
        </View>
      </View>

      <View className="gap-2">
        <Copy muted>PLAYBACK</Copy>
        <Card>
          <SettingsSwitch
            description={`Only room admins can skip ${labels.items}.`}
            disabled={disabled}
            label="Admins Only Skip"
            value={!settings.skipAllowed}
            onValueChange={(value) => updateSetting('skipAllowed', !value)}
          />
          <Divider />
          <SettingsSwitch
            description="Require votes before skipping."
            disabled={disabled || !settings.skipAllowed || mode === 'host'}
            label="Democratic skip"
            value={settings.democraticSkip}
            onValueChange={(value) => updateSetting('democraticSkip', value)}
          />
          <Divider />
          <SettingsSwitch
            description={`Remove each ${labels.item} after it plays.`}
            disabled={disabled}
            label="Remove played"
            value={settings.removeOnPlay}
            onValueChange={(value) => updateSetting('removeOnPlay', value)}
          />
          <Divider />
          <SettingsSwitch
            description={`Allow the same ${labels.item} more than once.`}
            disabled={disabled}
            label="Allow duplicates"
            value={settings.allowDuplicates}
            onValueChange={(value) => updateSetting('allowDuplicates', value)}
          />
          <Divider />
          <SettingsSwitch
            description={`Only authenticated room admins may add ${labels.items}.`}
            disabled={disabled}
            label="Admins only add"
            value={settings.onlyAdminAddPlaylistItems ?? false}
            onValueChange={(value) =>
              updateSetting('onlyAdminAddPlaylistItems', value)
            }
          />
          <Divider />
          <SettingsSwitch
            description="Allow adding playlists from provider links."
            disabled={disabled}
            label="Playlist import"
            value={settings.playlistImport}
            onValueChange={(value) => updateSetting('playlistImport', value)}
          />
          <Divider />
          <SettingsSwitch
            description={publicDescription}
            disabled={disabled || !hasPassword || flagged}
            label="Public"
            value={settings.public && !flagged}
            onValueChange={(value) => updateSetting('public', value)}
          />
        </Card>
      </View>

      <View className="gap-2">
        <Copy muted>ALLOWED SOURCES</Copy>
        <Card>
          <View className="gap-2">
            {availableProviders.map((provider) => {
              const isEnabled = settings.enabledSources.includes(provider);
              const providerName = getProviderDisplayName(provider);

              return (
                <Pressable
                  key={provider}
                  accessibilityLabel={`${isEnabled ? 'Disable' : 'Enable'} ${providerName}`}
                  accessibilityRole="switch"
                  accessibilityState={{ checked: isEnabled, disabled }}
                  className={classNames(
                    'min-h-14 items-center justify-center rounded-full border px-3 active:opacity-80',
                    disabled && 'opacity-40',
                    isEnabled && 'border-accent bg-accent/15',
                    !isEnabled &&
                      'border-mobile-border bg-mobile-surface dark:border-mobile-dark-border dark:bg-mobile-dark-surface',
                  )}
                  disabled={disabled}
                  onPress={() => toggleProvider(provider, !isEnabled)}
                >
                  <NativeProviderMark
                    provider={provider}
                    scheme={resolvedScheme}
                  />
                </Pressable>
              );
            })}
          </View>
          {availableProviders.length === 0 && (
            <Copy muted>No providers are currently available.</Copy>
          )}
        </Card>
      </View>
    </View>
  );
}

interface ModeButtonProps {
  active: boolean;
  disabled: boolean;
  label: string;
  mode: 'host' | 'server';
  onPress: () => void;
}

function ModeButton({
  active,
  disabled,
  label,
  mode,
  onPress,
}: ModeButtonProps) {
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="radio"
      accessibilityState={{ checked: active, disabled }}
      className={classNames(
        'min-h-touch min-w-0 flex-1 flex-row items-center justify-center gap-1.5 rounded-full border px-2.5 py-1.5 active:opacity-75',
        !active && 'border-transparent bg-transparent',
        active &&
          'border-mobile-border bg-mobile-card dark:border-mobile-dark-border dark:bg-mobile-dark-surface',
        disabled && 'opacity-70',
      )}
      disabled={disabled}
      onPress={onPress}
    >
      {active && (
        <View
          className={classNames(
            'size-2 rounded-full',
            mode === 'server' ? 'bg-accent' : 'bg-primary',
          )}
        />
      )}
      <Text
        numberOfLines={1}
        className={classNames(
          'font-heading min-w-0 shrink text-sm',
          active
            ? 'text-mobile-text dark:text-mobile-dark-text font-bold'
            : 'text-mobile-muted dark:text-mobile-dark-muted',
        )}
      >
        {label}
      </Text>
    </Pressable>
  );
}

function Divider() {
  return <View className="bg-mobile-border dark:bg-mobile-dark-border h-px" />;
}
