import { classNames } from '@vibes/shared';
import { NativePressable as Pressable } from '@vibes/ui/native';
import { releaseReactionCounts, releaseReactionLabel } from '@vibes/ui/shared';
import { lazy, Suspense, useState } from 'react';
import { Text, View } from 'react-native';
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { Copy } from '@/components/native';
import { ZoffIcon } from '@/components/zoff-icon';
import release from '@/constants/latest-release.json';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useReducedMotionPreference } from '@/hooks/use-reduced-motion-preference';
import { useReleaseReactions } from '@/hooks/use-release-reactions';

const ReactionPicker = lazy(() =>
  import('./reaction-picker').then((module) => ({
    default: module.ReactionPicker,
  })),
);

function ReactionRow() {
  const { reactions, busy, error, request } = useReleaseReactions(
    release.version,
  );
  const [pickerOpen, setPickerOpen] = useState(false);
  const theme = useAppTheme();
  const counts = releaseReactionCounts(reactions);

  function choose(emoji: string) {
    setPickerOpen(false);
    if (emoji !== reactions?.selected) void request(emoji);
  }

  return (
    <View className="border-mobile-border dark:border-mobile-dark-border gap-2 border-t pt-3">
      <Copy>React to this release</Copy>
      <View className="flex-row flex-wrap items-center gap-2">
        {counts.map(([emoji, count]) => {
          const selected = reactions?.selected === emoji;
          return (
            <Pressable
              key={emoji}
              accessibilityRole="button"
              accessibilityLabel={releaseReactionLabel(emoji, count)}
              accessibilityState={{ selected, disabled: busy || !reactions }}
              disabled={busy || !reactions}
              onPress={() => {
                choose(emoji);
              }}
              className={classNames(
                'min-h-11 min-w-14 flex-row items-center justify-center gap-1.5 rounded-full border px-2.5 active:opacity-65',
                selected
                  ? 'border-primary bg-primary/10'
                  : 'border-mobile-border dark:border-mobile-dark-border',
              )}
            >
              <Text className="text-xl">{emoji}</Text>
              <Copy>{count}</Copy>
              {selected && <Copy>✓</Copy>}
            </Pressable>
          );
        })}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            reactions?.selected ? 'Change reaction' : 'Add reaction'
          }
          accessibilityState={{ disabled: busy || !reactions }}
          disabled={busy || !reactions}
          className="min-h-11 min-w-11 items-center justify-center active:opacity-65 disabled:opacity-50"
          onPress={() => setPickerOpen(true)}
        >
          <View className="border-mobile-border dark:border-mobile-dark-border size-9 items-center justify-center rounded-full border">
            <ZoffIcon name="addReaction" size={20} color={theme.text} />
          </View>
        </Pressable>
      </View>
      {pickerOpen && (
        <Suspense fallback={null}>
          <ReactionPicker
            selected={reactions?.selected ?? null}
            onChoose={choose}
            onClose={() => setPickerOpen(false)}
          />
        </Suspense>
      )}
      {!!error && (
        <View className="flex-row flex-wrap items-center gap-2">
          <Text
            accessibilityLiveRegion="polite"
            className="font-body text-mobile-text dark:text-mobile-dark-text"
          >
            {error}
          </Text>
          {!reactions && (
            <Pressable
              accessibilityRole="button"
              className="min-h-11 justify-center"
              onPress={() => void request()}
            >
              <Copy>Retry</Copy>
            </Pressable>
          )}
        </View>
      )}
    </View>
  );
}

export function MobileReleaseNotes() {
  const [disclosure, setDisclosure] = useState<'unopened' | 'open' | 'closed'>(
    'unopened',
  );
  const expanded = disclosure === 'open';
  const theme = useAppTheme();
  const reduceMotion = useReducedMotionPreference();
  const contentHeight = useSharedValue(0);
  const progress = useDerivedValue(() =>
    withTiming(expanded && contentHeight.value > 0 ? 1 : 0, {
      duration: 300,
      easing: Easing.out(Easing.cubic),
      reduceMotion: reduceMotion ? ReduceMotion.Always : ReduceMotion.Never,
    }),
  );
  const panelStyle = useAnimatedStyle(() => ({
    height: progress.value * contentHeight.value,
    opacity: progress.value,
  }));
  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${progress.value * 45}deg` }],
  }));
  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        testID="app-version-card"
        accessibilityLabel={`What’s New in Zoff ${release.version}`}
        onPress={() =>
          setDisclosure((current) => (current === 'open' ? 'closed' : 'open'))
        }
        className="min-h-14 flex-row items-center justify-between gap-4 active:opacity-65"
      >
        <View className="min-w-0 flex-1 gap-0.5">
          <Text className="font-heading text-mobile-text dark:text-mobile-dark-text text-base font-bold">
            What’s New
          </Text>
          <Copy muted>Zoff Mobile {release.version}</Copy>
        </View>
        <View className="border-mobile-border dark:border-mobile-dark-border size-8 items-center justify-center rounded-full border">
          <Animated.View style={indicatorStyle}>
            <ZoffIcon name="add" size={16} color={theme.muted} />
          </Animated.View>
        </View>
      </Pressable>
      {disclosure !== 'unopened' && (
        <Animated.View
          style={panelStyle}
          className="overflow-hidden"
          accessibilityElementsHidden={!expanded}
          importantForAccessibility={expanded ? 'auto' : 'no-hide-descendants'}
          pointerEvents={expanded ? 'auto' : 'none'}
        >
          <View
            className="absolute inset-x-0 top-0 gap-4 pt-2 pb-3"
            onLayout={({ nativeEvent }) => {
              contentHeight.value = nativeEvent.layout.height;
            }}
          >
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
        </Animated.View>
      )}
    </View>
  );
}
