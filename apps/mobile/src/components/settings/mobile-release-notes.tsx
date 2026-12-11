import { changelogEmojis } from '@vibes/models';
import { classNames } from '@vibes/shared';
import { NativePressable as Pressable } from '@vibes/ui/native';
import { releaseReactionLabel } from '@vibes/ui/shared';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { Copy } from '@/components/native';
import release from '@/constants/latest-release.json';
import { useReleaseReactions } from '@/hooks/use-release-reactions';

function ReactionRow() {
  const { reactions, busy, error, request } = useReleaseReactions(
    release.version,
  );
  return (
    <View className="gap-2">
      <Copy>React to this release</Copy>
      <View className="flex-row flex-wrap gap-2">
        {changelogEmojis.map((emoji) => {
          const selected = reactions?.selected === emoji;
          const count = reactions?.counts[emoji] ?? 0;
          return (
            <Pressable
              key={emoji}
              accessibilityRole="button"
              accessibilityLabel={releaseReactionLabel(emoji, count)}
              accessibilityState={{ selected, disabled: busy || !reactions }}
              disabled={busy || !reactions}
              onPress={() => {
                if (!selected) void request(emoji);
              }}
              className={classNames(
                'min-h-11 min-w-16 flex-1 basis-16 flex-row items-center justify-center gap-1.5 rounded-full border px-2.5 active:opacity-65',
                selected
                  ? 'border-primary bg-primary/10'
                  : 'border-mobile-border dark:border-mobile-dark-border',
              )}
            >
              <Text className="text-xl">{emoji}</Text>
              {count > 0 && <Copy>{count}</Copy>}
              {selected && <Copy>✓</Copy>}
            </Pressable>
          );
        })}
      </View>
      {!!error && (
        <View className="flex-row flex-wrap items-center gap-2">
          <Text
            accessibilityLiveRegion="polite"
            className="font-body text-mobile-text dark:text-mobile-dark-text"
          >
            {error}
          </Text>
          <Pressable
            accessibilityRole="button"
            className="min-h-11 justify-center"
            onPress={() => void request()}
          >
            <Copy>Retry</Copy>
          </Pressable>
        </View>
      )}
    </View>
  );
}

export function MobileReleaseNotes() {
  const [expanded, setExpanded] = useState(false);
  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        testID="app-version-card"
        accessibilityLabel={`What’s New in Zoff ${release.version}`}
        onPress={() => setExpanded(!expanded)}
        className="min-h-14 flex-row items-center justify-between gap-4 active:opacity-65"
      >
        <View className="flex-1">
          <Text className="font-heading text-mobile-text dark:text-mobile-dark-text text-base">
            What’s New
          </Text>
          <Copy muted>Zoff Mobile {release.version}</Copy>
        </View>
        <Text className="text-accent text-2xl">{expanded ? '⌄' : '›'}</Text>
      </Pressable>
      {expanded && (
        <View className="gap-4 pt-2 pb-1">
          {(['features', 'fixes'] as const)
            .filter((section) => release[section].length > 0)
            .map((section) => (
              <View className="gap-1.5" key={section}>
                <Text
                  accessibilityRole="header"
                  className="font-heading text-mobile-text dark:text-mobile-dark-text text-base font-bold"
                >
                  {section === 'features' ? 'New' : 'Fixes'}
                </Text>
                {release[section].map((item) => (
                  <View key={item} className="flex-row gap-2">
                    <Copy muted>•</Copy>
                    <View className="flex-1">
                      <Copy muted>{item}</Copy>
                    </View>
                  </View>
                ))}
              </View>
            ))}
          <ReactionRow />
        </View>
      )}
    </View>
  );
}
