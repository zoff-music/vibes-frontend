import type { ProviderItem, SourceType } from '@vibes/models';
import {
  classNames,
  formatDuration,
  getProviderItemUrl,
  parseISODuration,
} from '@vibes/shared';
import {
  NativeProviderAttributionMark,
  NativePressable as Pressable,
} from '@vibes/ui/native';
import { getProviderDisplayName } from '@vibes/ui/shared';
import { Image } from 'expo-image';
import { Text, View } from 'react-native';

import { Empty } from '@/components/native';
import { useThemePreference } from '@/providers/theme-provider';

interface SearchResultsProps {
  loading: boolean;
  onAdd: (result: ProviderItem) => Promise<void>;
  provider: SourceType;
  results: ProviderItem[];
}

export function SearchResults({
  loading,
  onAdd,
  provider,
  results,
}: SearchResultsProps) {
  const [{ resolvedScheme }] = useThemePreference();

  return (
    <View>
      {results.map((result, index) => {
        const providerUrl = getProviderItemUrl(
          result.source,
          result.id,
          result.providerUrl,
        );
        const durationSeconds = result.duration
          ? parseISODuration(result.duration)
          : 0;

        return (
          <View
            className={classNames(
              'flex-row items-center border rounded-3xl border-mobile-border bg-mobile-card dark:border-mobile-dark-border dark:bg-mobile-dark-card',
              index > 0 && 'mt-3',
            )}
            key={`${result.source}:${result.id}`}
          >
            <Pressable
              accessibilityLabel={`Add ${result.title}`}
              className="min-h-18 min-w-0 flex-1 flex-row items-center gap-3 rounded-l-3xl py-3 pr-1 pl-3 active:opacity-80"
              onPress={() => void onAdd(result)}
            >
              <View className="h-12 w-16 overflow-hidden rounded-lg bg-black">
                <Image
                  contentFit="cover"
                  source={result.thumbnailUrl}
                  style={thumbnailImageStyle}
                />
              </View>
              <View className="min-w-0 flex-1 gap-1">
                <Text
                  numberOfLines={2}
                  className={classNames(
                    'font-bold font-heading text-sm',
                    'text-mobile-text dark:text-mobile-dark-text',
                  )}
                >
                  {result.title}
                </Text>
                <Text
                  numberOfLines={1}
                  className={classNames(
                    'font-heading text-xs',
                    'text-mobile-muted dark:text-mobile-dark-muted',
                  )}
                >
                  {result.publisher ?? getProviderDisplayName(result.source)}
                  {durationSeconds > 0
                    ? ` · ${formatDuration(durationSeconds)}`
                    : ''}
                </Text>
              </View>
            </Pressable>
            <NativeProviderAttributionMark
              provider={result.source}
              scheme={resolvedScheme}
              title={result.title}
              {...(providerUrl && { href: providerUrl })}
              className="mr-1"
            />
          </View>
        );
      })}
      {results.length === 0 && (
        <View className="min-h-64 px-8">
          {loading && <Empty loading>Searching for music…</Empty>}
          {!loading && (
            <Empty>
              Search {getProviderDisplayName(provider)} or paste a direct link.
            </Empty>
          )}
        </View>
      )}
    </View>
  );
}
const thumbnailImageStyle = {
  height: '100%' as const,
  width: '100%' as const,
};
