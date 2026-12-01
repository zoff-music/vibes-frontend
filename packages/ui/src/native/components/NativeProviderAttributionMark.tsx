import type { SourceType } from '@vibes/models';
import { classNames, safeWrapAsync } from '@vibes/shared';
import { Linking, View } from 'react-native';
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
}

/**
 * Per-item provider attribution for native mobile and Android TV surfaces.
 * Reserves at least one full YouTube play-triangle height of clear space on
 * every side (12dp at 24dp icon height, 16dp at 28dp icon height).
 */
export function NativeProviderAttributionMark({
  className,
  href,
  onPress,
  provider,
  scheme,
  size = 'default',
  title,
}: NativeProviderAttributionMarkProps) {
  const providerName = getProviderDisplayName(provider);
  const zoneClass = classNames(
    'shrink-0 items-center justify-center',
    size === 'lg' && 'min-h-15 min-w-20 p-4',
    size === 'default' && 'min-h-12 min-w-16 p-3',
    className,
  );
  const handlePress = () => {
    if (onPress) {
      onPress();

      return;
    }

    if (!href) return;

    void safeWrapAsync(Linking.openURL(href));
  };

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
