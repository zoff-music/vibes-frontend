import {
  generatedPlaylistPromptMaxLength,
  type Providers,
  type RoomType,
} from '@vibes/models';
import { classNames } from '@vibes/shared';
import { NativePressable as Pressable } from '@vibes/ui/native';
import { getProviderDisplayName, getRoomLabels } from '@vibes/ui/shared';
import { ScrollView, Text, View } from 'react-native';
import { Button, Copy, Field, IconButton, Screen } from '@/components/native';
import { ScreenSafeArea as SafeAreaView } from '@/components/screen-safe-area';
import { SearchResults } from '@/components/search-results';
import { TabButton } from '@/components/tab-button';
import { ZoffIcon } from '@/components/zoff-icon';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useProviderSearch } from '@/hooks/use-provider-search';

interface SearchRemoteCredentials {
  controllerToken: string;
  remoteId: string;
}

interface SearchSheetProps {
  roomType: RoomType;
  canGenerate: boolean;
  generationUnavailableReason: string;
  onAdded?: () => Promise<void>;
  onClose: () => void;
  onGenerated: () => Promise<void>;
  playlistImportAllowed: boolean;
  providersOverride?: Providers;
  remoteCredentials?: SearchRemoteCredentials;
  roomIdOverride?: string;
}

export function SearchSheet({
  roomType,
  canGenerate,
  generationUnavailableReason,
  onAdded,
  onClose,
  onGenerated,
  playlistImportAllowed,
  providersOverride,
  remoteCredentials,
  roomIdOverride,
}: SearchSheetProps) {
  const theme = useAppTheme();
  const labels = getRoomLabels(roomType);
  const [
    {
      authenticationRequired,
      enabledProviders,
      error,
      isAIMode,
      loading,
      playlist,
      provider,
      query,
      results,
    },
    {
      authenticate,
      add,
      addPlaylist,
      search,
      setProvider,
      toggleAIMode,
      updateQuery,
    },
  ] = useProviderSearch({
    roomType,
    canGenerate,
    generationUnavailableReason,
    onClose,
    onGenerated,
    playlistImportAllowed,
    ...(onAdded
      ? {
          onAdded,
        }
      : {}),
    ...(providersOverride
      ? {
          providersOverride,
        }
      : {}),
    ...(remoteCredentials
      ? {
          remoteCredentials,
        }
      : {}),
    ...(roomIdOverride
      ? {
          roomIdOverride,
        }
      : {}),
  });

  return (
    <Screen>
      <SafeAreaView pageSheet edges={['top', 'bottom']} style={safeAreaStyle}>
        <ScrollView
          contentInsetAdjustmentBehavior="never"
          contentContainerClassName="w-full max-w-3xl self-center px-5 pt-4 pb-32"
          keyboardShouldPersistTaps="handled"
        >
          <View className="mb-6">
            <View className="min-h-13 flex-row items-center justify-between">
              <Text
                className={classNames(
                  'font-heading text-2xl',
                  'text-mobile-text dark:text-mobile-dark-text',
                )}
              >
                {isAIMode ? 'Fill playlist' : labels.add}
              </Text>
              <IconButton
                accessibilityLabel={`Close ${labels.add.toLowerCase()}`}
                icon="close"
                onPress={onClose}
              />
            </View>
            <View className="mt-2">
              <Copy muted>
                {isAIMode
                  ? 'Describe the playlist you want AI to build.'
                  : playlistImportAllowed
                    ? `Search or paste a ${labels.item} or playlist link.`
                    : `Search or paste a ${labels.item} link.`}
              </Copy>
            </View>
          </View>
          {!isAIMode && enabledProviders.length > 0 && (
            <View className="mb-4 flex-row items-center justify-between gap-3">
              <View
                accessibilityRole="tablist"
                className="border-mobile-border bg-mobile-surface/80 dark:border-mobile-dark-border dark:bg-mobile-dark-card/90 flex-1 flex-row items-center gap-1 rounded-full border p-1"
              >
                {enabledProviders.map((source) => (
                  <TabButton
                    key={source}
                    variant="segment"
                    label={getProviderDisplayName(source)}
                    selected={provider === source}
                    onPress={() => setProvider(source)}
                  />
                ))}
              </View>
              {enabledProviders.length === 1 && roomType === 'MUSIC' && (
                <Text className="font-heading text-mobile-muted dark:text-mobile-dark-muted shrink-0 text-xs">
                  Only {getProviderDisplayName(enabledProviders[0])} enabled in
                  room
                </Text>
              )}
            </View>
          )}
          <View className="mb-4 flex-row items-center gap-3">
            <View className="min-w-0 flex-1">
              <Field
                autoCapitalize={isAIMode ? 'sentences' : 'none'}
                inputClassName="max-h-13 overflow-hidden"
                multiline={false}
                numberOfLines={1}
                value={query}
                onChangeText={updateQuery}
                onSubmitEditing={() => void search()}
                placeholder={
                  isAIMode
                    ? roomType === 'WATCH'
                      ? 'A trip through the solar system'
                      : 'Late-night synthwave for a rainy drive'
                    : `Search ${getProviderDisplayName(provider)} or paste a link`
                }
              />
            </View>
            <View className="size-13">
              <Pressable
                accessibilityLabel={
                  isAIMode ? 'Turn off AI mode' : 'Fill playlist with AI'
                }
                accessibilityRole="switch"
                accessibilityState={{
                  checked: isAIMode,
                }}
                className={classNames(
                  'size-13 items-center justify-center border active:opacity-70',
                  'rounded-full',
                  isAIMode && 'border-accent bg-accent',
                  !isAIMode &&
                    'border-mobile-border bg-mobile-card dark:border-mobile-dark-border dark:bg-mobile-dark-card',
                  !isAIMode && false && 'border-[#55ffad] bg-[#010c08]',
                  !canGenerate && 'opacity-45',
                )}
                onPress={toggleAIMode}
              >
                <ZoffIcon
                  color={isAIMode ? '#ffffff' : theme.text}
                  name="sparkles"
                  size={22}
                />
              </Pressable>
            </View>
          </View>
          {isAIMode && (
            <View className="mb-4">
              <Copy muted>
                {query.length}/{generatedPlaylistPromptMaxLength}
              </Copy>
            </View>
          )}
          {!canGenerate && (
            <View className="mb-4">
              <Copy muted>{generationUnavailableReason}</Copy>
            </View>
          )}
          <View className="mb-4">
            <Button
              disabled={
                loading || (isAIMode && (!canGenerate || !query.trim()))
              }
              icon={isAIMode ? 'sparkles' : 'search'}
              label={
                loading
                  ? isAIMode
                    ? 'Starting generation…'
                    : 'Searching…'
                  : isAIMode
                    ? 'Generate playlist'
                    : 'Search'
              }
              onPress={() => void search()}
            />
          </View>
          {authenticationRequired && (
            <View className="mb-4 gap-2">
              <Copy>
                This list seems to be private, authenticate to import it
              </Copy>
              <Button
                disabled={loading}
                label="Authenticate"
                onPress={() => void authenticate()}
              />
            </View>
          )}
          {playlist && !isAIMode && (
            <View className="mb-4">
              {(playlist.skippedEmbeddingCount ?? 0) > 0 && (
                <Copy muted>
                  Skipped {playlist.skippedEmbeddingCount} videos because
                  YouTube does not allow them to play in embedded players.
                </Copy>
              )}
              {(playlist.skippedRoomTypeCount ?? 0) > 0 && (
                <Copy muted>
                  Skipped {playlist.skippedRoomTypeCount} non-music videos. Use
                  a Watch room to import videos from other categories.
                </Copy>
              )}
              {playlist.truncated && (
                <Copy muted>
                  Only the first 5,000 playlist entries are checked. Eligible
                  items from those entries will be imported.
                </Copy>
              )}
              <Button
                disabled={loading || playlist.items.length === 0}
                label={`Add all ${playlist.items.length} ${labels.items}`}
                onPress={() => void addPlaylist()}
              />
            </View>
          )}
          {Boolean(error) && (
            <Text
              accessibilityRole="alert"
              className="font-heading text-error mb-4"
            >
              {error}
            </Text>
          )}
          {!isAIMode && (!error || results.length > 0) && (
            <SearchResults
              loading={loading}
              onAdd={add}
              provider={provider}
              results={results}
            />
          )}
          {!isAIMode && playlist && playlist.items.length > 100 && (
            <Copy muted>
              and {(playlist.items.length - 100).toLocaleString()} more
            </Copy>
          )}
        </ScrollView>
      </SafeAreaView>
    </Screen>
  );
}
const safeAreaStyle = {
  flex: 1,
};
