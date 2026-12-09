import type { SourceType } from '@vibes/models';
import { classNames, safeWrapAsync } from '@vibes/shared';
import { Linking, Text, View } from 'react-native';
import { getProviderDisplayName } from '../../shared';
import { NativePressable } from './NativePressable';
import {
  NativeProviderIcon,
  type NativeProviderIconSize,
  type NativeProviderScheme,
} from './NativeProviderMark';

interface NativeProviderAttributionMarkProps {
  className?: string;
  href?: string | null;
  onPress?: () => void;
  provider: SourceType;
  scheme: NativeProviderScheme;
  size?: NativeProviderIconSize;
  title: string;
  variant?: 'icon' | 'text';
}

/**
 * Per-item provider attribution for native mobile and Android TV surfaces.
 * The icon variant reserves at least one full YouTube play-triangle height of
 * clear space on every side (12dp at 24dp icon height, 16dp at 28dp icon
 * height). The text variant renders a compact, non-invasive provider label for
 * room queue lists.
 */
export function NativeProviderAttributionMark({
  className,
  href,
  onPress,
  provider,
  scheme,
  size = 'default',
  title,
  variant = 'icon',
}: NativeProviderAttributionMarkProps) {
  const providerName = getProviderDisplayName(provider);
  const handlePress = () => {
    if (onPress) {
      onPress();

      return;
    }

    if (!href) return;

    void safeWrapAsync(Linking.openURL(href));
  };

  if (variant === 'text') {
    const label = (
      <Text
        numberOfLines={1}
        className={classNames(
          'font-heading',
          size === 'lg' ? 'text-xs' : 'text-caption',
          scheme === 'dark'
            ? 'text-native-dark-muted'
            : 'text-native-muted dark:text-native-dark-muted',
        )}
      >
        {providerName}
      </Text>
    );

    if (href || onPress) {
      return (
        <NativePressable
          accessibilityLabel={`Open ${title} on ${providerName}`}
          accessibilityRole="link"
          className={classNames(
            'min-h-8 shrink-0 items-center justify-center rounded-lg px-2 py-1 active:opacity-70',
            className,
          )}
          onPress={handlePress}
        >
          {label}
        </NativePressable>
      );
    }

    return (
      <View
        className={classNames(
          'shrink-0 items-center justify-center px-1.5 py-1',
          className,
        )}
      >
        {label}
      </View>
    );
  }

  const zoneClass = classNames(
    'shrink-0 items-center justify-center',
    size === 'lg' && 'min-h-15 min-w-20 p-4',
    size === 'default' && 'min-h-12 min-w-16 p-3',
    className,
  );

  if (href || onPress) {
    return (
      <NativePressable
        accessibilityLabel={`Open ${title} on ${providerName}`}
        accessibilityRole="link"
        className={classNames(zoneClass, 'rounded-xl active:opacity-80')}
        onPress={handlePress}
      >
        <NativeProviderIcon provider={provider} scheme={scheme} size={size} />
      </NativePressable>
    );
  }

  return (
    <View
      accessible
      accessibilityLabel={providerName}
      accessibilityRole="image"
      className={zoneClass}
    >
      <NativeProviderIcon provider={provider} scheme={scheme} size={size} />
    </View>
  );
}
