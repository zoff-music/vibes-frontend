import type { SessionProfile } from '@vibes/models';
import { classNames, safeWrapAsync } from '@vibes/shared';
import { NativePressable as Pressable } from '@vibes/ui/native';
import { getProviderDisplayName, issueReportLink } from '@vibes/ui/shared';
import { useCallback, useEffect, useState } from 'react';
import { Linking, ScrollView, Switch, Text, View } from 'react-native';
import {
  Card,
  ContentColumn,
  Copy,
  Heading,
  Screen,
} from '@/components/native';
import { ProfileSettingsSheet } from '@/components/profile-settings-sheet';
import { RoomSettingsSheet } from '@/components/room-settings-sheet';
import { ScreenSafeArea as SafeAreaView } from '@/components/screen-safe-area';
import {
  ScrollEdgeFades,
  useScrollEdgeFades,
} from '@/components/scroll-edge-fades';
import { Toast, useToast } from '@/components/toast';
import { ZoffIcon, type ZoffIconName } from '@/components/zoff-icon';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useTabletLandscapeLayout } from '@/hooks/use-tablet-landscape-layout';
import {
  usePlaybackActions,
  usePlaybackSession,
  useRoomActions,
  useRoomSession,
} from '@/providers/app-provider';
import { useChatPreference } from '@/providers/chat-preference-provider';
import { useCoverTint } from '@/providers/cover-tint-provider';
import { useInitialData } from '@/providers/initial-data-provider';
import { usePhoneNavigationGeometry } from '@/providers/phone-navigation-provider';
import { useRoomLibrary } from '@/providers/room-library-provider';
import { useThemePreference } from '@/providers/theme-provider';
import { DeviceRemoteSettings } from './device-remote-settings';
import { MobileReleaseNotes } from './mobile-release-notes';

type ThemeCardMode = 'auto' | 'light' | 'dark';

const themeOptions: readonly {
  mode: ThemeCardMode;
  icon: ZoffIconName;
  label: string;
  caption: string;
}[] = [
  { mode: 'auto', icon: 'auto', label: 'Auto', caption: 'Match system' },
  { mode: 'light', icon: 'sun', label: 'Light', caption: 'Lavender light' },
  { mode: 'dark', icon: 'moon', label: 'Dark', caption: 'Plum night' },
];

export function SettingsScreen() {
  const chat = useChatPreference();
  const [coverTint, setCoverTintEnabled] = useCoverTint();
  const { playerEnabled, playerPreferenceLoaded } = usePlaybackSession();
  const { providers, room } = useRoomSession();
  const { setPlayerEnabled } = usePlaybackActions();
  const { forgetRoomAdminPassword, refresh, rememberRoomAdminPassword } =
    useRoomActions();
  const [libraryRooms] = useRoomLibrary();
  const [roomSettingsVisible, setRoomSettingsVisible] = useState(false);
  const [profileSettingsVisible, setProfileSettingsVisible] = useState(false);
  const loadedProfile = useInitialData().profile;
  const [profile, setProfile] = useState(loadedProfile);
  const { showToast } = useToast();

  const reportIssue = async () => {
    const [error] = await safeWrapAsync(Linking.openURL(issueReportLink.href));
    if (error)
      showToast(
        'Could not open GitHub. Try the Report an issue link on zoff.me.',
      );
  };

  useEffect(() => {
    if (!loadedProfile) return;

    setProfile(loadedProfile);
  }, [loadedProfile]);

  const handleProfileSaved = useCallback(
    (savedProfile: SessionProfile) => {
      setProfile(savedProfile);
      showToast('Display name saved.', 'success');
    },
    [showToast],
  );

  const [{ preference, warning: themeWarning }, setPreference] =
    useThemePreference();
  const theme = useAppTheme();
  const { isTablet } = useTabletLandscapeLayout();
  const scrollEdgeFades = useScrollEdgeFades();
  const { clearance } = usePhoneNavigationGeometry();

  const recentCount = libraryRooms.filter(
    (entry) => entry.visitedAt > 0,
  ).length;
  const favouriteCount = libraryRooms.filter((entry) => entry.favourite).length;
  const adminCount = libraryRooms.filter((entry) => entry.admin).length;
  const displayName = profile?.name?.trim() || 'Display name';
  const avatarInitial = (displayName[0] ?? 'Z').toUpperCase();

  return (
    <Screen>
      <SafeAreaView edges={['top']} style={safeAreaStyle}>
        <View className="flex-1">
          <ScrollView
            automaticallyAdjustKeyboardInsets
            keyboardShouldPersistTaps="handled"
            automaticallyAdjustContentInsets={false}
            automaticallyAdjustsScrollIndicatorInsets={false}
            contentInsetAdjustmentBehavior="never"
            onContentSizeChange={scrollEdgeFades.onContentSizeChange}
            onLayout={scrollEdgeFades.onLayout}
            onScroll={scrollEdgeFades.onScroll}
            scrollEventThrottle={16}
          >
            <View
              className="gap-4 p-4 pb-30"
              {...(clearance !== null && {
                style: { paddingBottom: clearance },
              })}
            >
              <ContentColumn>
                <View className={classNames('gap-5', isTablet && 'px-4 pt-12')}>
                  <View className="gap-1 px-1">
                    <Heading>Settings</Heading>
                    <Copy muted>
                      Account, appearance, playback, and connected devices.
                    </Copy>
                  </View>

                  <View
                    className={classNames(
                      isTablet ? 'flex-row items-start gap-5' : 'gap-5',
                    )}
                  >
                    <View
                      className={classNames(
                        isTablet ? 'min-w-0 flex-1 gap-5' : 'gap-5',
                      )}
                    >
                      <View className="gap-2">
                        <SectionLabel label="Account & Library" />
                        <Card>
                          <Pressable
                            accessibilityRole="button"
                            onPress={() => setProfileSettingsVisible(true)}
                            className="min-h-14 flex-row items-center gap-3.5 active:opacity-65"
                          >
                            <View className="bg-primary/20 size-11 shrink-0 items-center justify-center rounded-full">
                              <Text className="font-heading text-primary text-lg font-bold">
                                {avatarInitial}
                              </Text>
                            </View>
                            <View className="min-w-0 flex-1 gap-0.5">
                              <Text
                                numberOfLines={1}
                                className="font-heading text-mobile-text dark:text-mobile-dark-text text-base font-bold"
                              >
                                {displayName}
                              </Text>
                              <Copy muted>
                                Shown in chat, People, and song additions.
                              </Copy>
                            </View>
                            <Text className="font-heading text-accent text-2xl">
                              ›
                            </Text>
                          </Pressable>
                          <View className="bg-mobile-border dark:bg-mobile-dark-border h-px" />
                          <View className="flex-row items-center justify-between gap-2 pt-1">
                            <LibraryStat count={recentCount} label="Recent" />
                            <LibraryStat
                              count={favouriteCount}
                              label="Favourites"
                            />
                            <LibraryStat count={adminCount} label="My Rooms" />
                          </View>
                        </Card>
                      </View>

                      <View className="gap-2">
                        <SectionLabel label="Appearance" />
                        <Card>
                          <View className="flex-row gap-2.5">
                            {themeOptions.map((option) => (
                              <View className="flex-1" key={option.mode}>
                                <ThemeSwatchCard
                                  active={preference === option.mode}
                                  caption={option.caption}
                                  icon={option.icon}
                                  label={option.label}
                                  mode={option.mode}
                                  onPress={() =>
                                    void setPreference(option.mode)
                                  }
                                />
                              </View>
                            ))}
                          </View>
                          <View className="bg-mobile-border dark:bg-mobile-dark-border h-px" />
                          <View className="min-h-12 flex-row items-center justify-between gap-4">
                            <View className="min-w-0 flex-1 gap-0.5">
                              <Text className="font-heading text-mobile-text dark:text-mobile-dark-text text-base">
                                Match cover tint color
                              </Text>
                              <Copy muted>
                                Tint the app using the current track’s artwork.
                              </Copy>
                            </View>
                            <Switch
                              accessibilityLabel="Match cover tint color"
                              disabled={!coverTint.loaded}
                              value={coverTint.enabled}
                              ios_backgroundColor={theme.surface}
                              trackColor={{
                                false: theme.surface,
                                true: theme.accent,
                              }}
                              onValueChange={(value) =>
                                void setCoverTintEnabled(value)
                              }
                            />
                          </View>
                        </Card>
                        <Toast message={themeWarning} />
                      </View>
                    </View>

                    <View
                      className={classNames(
                        isTablet ? 'min-w-0 flex-1 gap-5' : 'gap-5',
                      )}
                    >
                      <View className="gap-2">
                        <SectionLabel label="Playback & Room" />
                        <Card>
                          <View className="min-h-14 flex-row items-center justify-between gap-4 py-1">
                            <View className="min-w-0 flex-1 gap-0.5">
                              <Text className="font-heading text-mobile-text dark:text-mobile-dark-text text-base">
                                Player enabled
                              </Text>
                              <Copy muted>
                                Play audio and video on this device while in a
                                room.
                              </Copy>
                            </View>
                            <Switch
                              disabled={!playerPreferenceLoaded}
                              ios_backgroundColor={theme.surface}
                              trackColor={{
                                false: theme.surface,
                                true: theme.accent,
                              }}
                              value={playerEnabled}
                              onValueChange={(enabled) =>
                                void setPlayerEnabled(enabled)
                              }
                            />
                          </View>
                          <View className="bg-mobile-border dark:bg-mobile-dark-border h-px" />
                          <View className="min-h-14 flex-row items-center justify-between gap-4 py-1">
                            <View className="min-w-0 flex-1 gap-0.5">
                              <Text className="font-heading text-mobile-text dark:text-mobile-dark-text text-base">
                                Show chat
                              </Text>
                              <Copy muted>
                                Enable the Chat tab inside active rooms.
                              </Copy>
                            </View>
                            <Switch
                              accessibilityLabel="Chat"
                              disabled={!chat.loaded}
                              value={chat.enabled}
                              ios_backgroundColor={theme.surface}
                              trackColor={{
                                false: theme.surface,
                                true: theme.accent,
                              }}
                              onValueChange={(value) =>
                                void chat.setEnabled(value)
                              }
                            />
                          </View>
                          {Boolean(chat.warning) && (
                            <Copy muted>{chat.warning}</Copy>
                          )}
                          <View className="bg-mobile-border dark:bg-mobile-dark-border h-px" />
                          <SettingsRow
                            description={
                              room
                                ? `${room.mode} mode · ${room.settings.enabledSources.map(getProviderDisplayName).join(', ')}`
                                : 'Join a room to configure its settings.'
                            }
                            disabled={!room}
                            label={room?.name ?? 'No active room'}
                            onPress={() => setRoomSettingsVisible(true)}
                          />
                        </Card>
                      </View>

                      <DeviceRemoteSettings />

                      <View className="gap-2">
                        <SectionLabel label="About" />
                        <Card>
                          <MobileReleaseNotes />
                          <View className="bg-mobile-border dark:bg-mobile-dark-border h-px" />
                          <SettingsRow
                            label={issueReportLink.label}
                            description={issueReportLink.description}
                            onPress={reportIssue}
                            testID="settings-report-issue"
                          />
                          <View className="bg-mobile-border dark:bg-mobile-dark-border h-px" />
                          <SettingsRow
                            description="Playback uses each provider’s official embedded player."
                            label={
                              providers.length
                                ? providers
                                    .map(getProviderDisplayName)
                                    .join(' · ')
                                : 'No providers enabled'
                            }
                            showDisclosure={false}
                          />
                          <View className="bg-mobile-border dark:bg-mobile-dark-border h-px" />
                          <SettingsRow
                            label="Privacy policy"
                            onPress={() =>
                              void Linking.openURL(
                                'https://zoff.me/privacy-policy',
                              )
                            }
                          />
                          <View className="bg-mobile-border dark:bg-mobile-dark-border h-px" />
                          <SettingsRow
                            label="Terms of service"
                            onPress={() =>
                              void Linking.openURL(
                                'https://zoff.me/terms-of-service',
                              )
                            }
                          />
                        </Card>
                      </View>
                    </View>
                  </View>

                  {room && (
                    <RoomSettingsSheet
                      providers={providers}
                      room={room}
                      visible={roomSettingsVisible}
                      onAuthenticated={rememberRoomAdminPassword}
                      onClose={() => setRoomSettingsVisible(false)}
                      onLoggedOut={forgetRoomAdminPassword}
                      onUpdated={refresh}
                    />
                  )}
                  <ProfileSettingsSheet
                    initialProfile={profile}
                    visible={profileSettingsVisible}
                    onClose={() => setProfileSettingsVisible(false)}
                    onSaved={handleProfileSaved}
                  />
                </View>
              </ContentColumn>
            </View>
          </ScrollView>
          <ScrollEdgeFades
            backgroundColor={theme.background}
            bottomVisible={scrollEdgeFades.bottomVisible}
            topVisible={scrollEdgeFades.topVisible}
          />
        </View>
      </SafeAreaView>
    </Screen>
  );
}

interface SectionLabelProps {
  label: string;
}

function SectionLabel({ label }: SectionLabelProps) {
  return (
    <Text className="font-heading text-mobile-muted dark:text-mobile-dark-muted px-1 text-xs uppercase">
      {label}
    </Text>
  );
}

interface LibraryStatProps {
  count: number;
  label: string;
}

function LibraryStat({ count, label }: LibraryStatProps) {
  return (
    <View className="bg-mobile-surface dark:bg-mobile-dark-surface flex-1 items-center rounded-xl py-2.5">
      <Text className="font-heading text-mobile-text dark:text-mobile-dark-text text-lg font-bold">
        {count}
      </Text>
      <Text className="font-heading text-mobile-muted dark:text-mobile-dark-muted text-xs">
        {label}
      </Text>
    </View>
  );
}

interface ThemeSwatchCardProps {
  active: boolean;
  caption: string;
  icon: ZoffIconName;
  label: string;
  mode: ThemeCardMode;
  onPress: () => void;
}

function ThemeSwatchCard({
  active,
  caption,
  icon,
  label,
  mode,
  onPress,
}: ThemeSwatchCardProps) {
  const theme = useAppTheme();

  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: active }}
      onPress={onPress}
      className={classNames(
        'gap-2 rounded-3xl border p-2 active:opacity-80',
        active && 'border-primary bg-primary/10',
        !active &&
          'border-mobile-border bg-mobile-surface/70 dark:border-mobile-dark-border dark:bg-mobile-dark-surface/70',
      )}
    >
      <View className="border-mobile-border dark:border-mobile-dark-border h-14 w-full overflow-hidden rounded-xl border">
        {mode === 'light' && <LightSwatchPane />}
        {mode === 'dark' && <DarkSwatchPane />}
        {mode === 'auto' && (
          <View className="size-full flex-row">
            <View className="h-full flex-1">
              <LightSwatchPane />
            </View>
            <View className="h-full flex-1">
              <DarkSwatchPane />
            </View>
          </View>
        )}
      </View>
      <View className="flex-row items-center justify-between gap-1 px-0.5">
        <View className="min-w-0 flex-1">
          <View className="flex-row items-center gap-1">
            <ZoffIcon
              color={active ? theme.pink : theme.muted}
              name={icon}
              size={12}
            />
            <Text
              numberOfLines={1}
              className="font-heading text-mobile-text dark:text-mobile-dark-text text-xs font-bold"
            >
              {label}
            </Text>
          </View>
          <Text
            numberOfLines={1}
            className="font-heading text-mobile-muted dark:text-mobile-dark-muted text-[10px]"
          >
            {caption}
          </Text>
        </View>
        {active && (
          <View className="bg-primary size-4 shrink-0 items-center justify-center rounded-full">
            <ZoffIcon color="#ffffff" name="check" size={10} />
          </View>
        )}
      </View>
    </Pressable>
  );
}

function LightSwatchPane() {
  return (
    <View className="bg-mobile-background size-full justify-between p-1.5">
      <View className="flex-row items-center gap-1">
        <View className="bg-primary size-1.5 rounded-full" />
        <View className="bg-mobile-surface h-1.5 w-6 rounded-full" />
      </View>
      <View className="gap-1">
        <View className="bg-mobile-card h-2 w-full rounded" />
        <View className="flex-row gap-1">
          <View className="bg-primary h-1.5 w-4 rounded-full" />
          <View className="bg-accent h-1.5 w-3 rounded-full" />
        </View>
      </View>
    </View>
  );
}

function DarkSwatchPane() {
  return (
    <View className="bg-mobile-dark-background size-full justify-between p-1.5">
      <View className="flex-row items-center gap-1">
        <View className="bg-primary size-1.5 rounded-full" />
        <View className="bg-mobile-dark-surface h-1.5 w-6 rounded-full" />
      </View>
      <View className="gap-1">
        <View className="bg-mobile-dark-card h-2 w-full rounded" />
        <View className="flex-row gap-1">
          <View className="bg-primary h-1.5 w-4 rounded-full" />
          <View className="bg-accent h-1.5 w-3 rounded-full" />
        </View>
      </View>
    </View>
  );
}

interface SettingsRowProps {
  description?: string;
  disabled?: boolean;
  label: string;
  onPress?: () => void;
  showDisclosure?: boolean;
  testID?: string;
}

function SettingsRow({
  description,
  disabled,
  label,
  onPress,
  showDisclosure = true,
  testID,
}: SettingsRowProps) {
  return (
    <Pressable
      accessibilityRole={disabled || !onPress ? 'text' : 'button'}
      className={classNames(
        'min-h-14 flex-row items-center justify-between gap-4 will-change-pressable active:opacity-60',
        disabled && 'opacity-70',
      )}
      disabled={disabled || !onPress}
      onPress={onPress}
      testID={testID}
    >
      <View className="min-w-0 flex-1 gap-0.5">
        <Text
          className={classNames(
            'font-heading text-base',
            'text-mobile-text dark:text-mobile-dark-text',
          )}
        >
          {label}
        </Text>
        {description && <Copy muted>{description}</Copy>}
      </View>
      {!disabled && showDisclosure && (
        <Text className={classNames('font-heading text-2xl', 'text-accent')}>
          ›
        </Text>
      )}
    </Pressable>
  );
}
const safeAreaStyle = {
  flex: 1,
};
