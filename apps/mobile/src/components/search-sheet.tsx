import {
  generatedPlaylistPromptMaxLength,
  type Providers,
  providerSearchMinLength,
  type RoomType,
} from '@vibes/models';
import {
  getProviderDisplayName,
  getRoomLabels,
  playlistPromptExamples,
} from '@vibes/ui/shared';
import { ScrollView, Text, View } from 'react-native';
import { GenerationToggle } from '@/components/generation-toggle';
import { Button, Copy, Field, Screen, SheetHeader } from '@/components/native';
import { ScreenSafeArea as SafeAreaView } from '@/components/screen-safe-area';
import { SearchResults } from '@/components/search-results';
import { TabButton } from '@/components/tab-button';
import { useProviderSearch } from '@/hooks/use-provider-search';

interface SearchRemoteCredentials {
  controllerToken: string;
  remoteId: string;
}

interface SearchSheetProps {
  roomType: RoomType;
  roomDetailsMessage?: string;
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
  roomDetailsMessage,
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

  const title = isAIMode ? 'Fill playlist' : labels.add;
  const canSubmit =
    !loading &&
    (isAIMode
      ? canGenerate && Boolean(query.trim())
      : enabledProviders.length > 0 &&
        query.trim().length >= providerSearchMinLength);
  const submit = () => {
    if (canSubmit) void search();
  };

  return (
    <Screen>
      <SafeAreaView pageSheet edges={['top', 'bottom']} className="flex-1">
        <SheetHeader
          title={title}
          closeLabel={
            isAIMode ? 'Close playlist fill' : `Close ${labels.item} search`
          }
          onClose={onClose}
        />
        <ScrollView
          contentInsetAdjustmentBehavior="never"
          contentContainerClassName="w-full max-w-3xl self-center px-5 pb-32"
          automaticallyAdjustKeyboardInsets
          keyboardShouldPersistTaps="handled"
        >
          <View className="mb-4">
            <Copy muted>
              {isAIMode
                ? 'Describe the playlist you want AI to build.'
                : playlistImportAllowed
                  ? `Search or paste a ${labels.item} or playlist link.`
                  : `Search or paste a ${labels.item} link.`}
            </Copy>
          </View>
          {!isAIMode && enabledProviders.length === 0 && (
            <View className="mb-4">
              <Copy muted>
                {roomDetailsMessage || 'This room has no enabled providers.'}
              </Copy>
            </View>
          )}
          {!isAIMode && enabledProviders.length > 0 && (
            <View className="mb-4 gap-2">
              <View
                accessibilityRole="tablist"
                className="border-mobile-border bg-mobile-surface/80 dark:border-mobile-dark-border dark:bg-mobile-dark-card/90 flex-row items-center gap-1 rounded-full border p-1"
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
                <Text className="font-heading text-mobile-muted dark:text-mobile-dark-muted text-sm">
                  Only {getProviderDisplayName(enabledProviders[0])} enabled in
                  room
                </Text>
              )}
            </View>
          )}
          <View className="mb-4 flex-row items-center gap-3">
            <View className="min-w-0 flex-1">
              <Field
                editable={isAIMode || enabledProviders.length > 0}
                autoCapitalize={isAIMode ? 'sentences' : 'none'}
                accessibilityLabel={
                  isAIMode
                    ? 'Playlist description'
                    : `Search ${getProviderDisplayName(provider)}`
                }
                returnKeyType={isAIMode ? 'go' : 'search'}
                {...(isAIMode && {
                  maxLength: generatedPlaylistPromptMaxLength,
                })}
                value={query}
                onChangeText={updateQuery}
                onSubmitEditing={submit}
                placeholder={
                  isAIMode
                    ? playlistPromptExamples[roomType][0]
                    : `Search ${getProviderDisplayName(provider)}…`
                }
              />
            </View>
            <GenerationToggle
              active={isAIMode}
              disabled={loading || (!canGenerate && !isAIMode)}
              label="Fill playlist with AI"
              onPress={toggleAIMode}
            />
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
              disabled={!canSubmit}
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
              onPress={submit}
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
