import { classNames } from '@vibes/shared';
import { StyleSheet, View } from 'react-native';
import { CastButton as NativeCastButton } from 'react-native-google-cast';
import { ZoffIcon } from '@/components/zoff-icon';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useRoomCast } from '@/hooks/use-room-cast';

export function CastButton() {
  const theme = useAppTheme();
  useRoomCast();

  return (
    <View
      className={classNames(
        'size-13 items-center justify-center border active:opacity-65',
        'rounded-full border-mobile-border bg-mobile-card/90 dark:border-mobile-dark-border dark:bg-mobile-dark-card/90',
      )}
    >
      <NativeCastButton
        accessibilityLabel="Cast room"
        style={StyleSheet.absoluteFill}
      />

      <View
        className={classNames(
          'absolute inset-0 items-center justify-center',
          'rounded-full bg-mobile-card dark:bg-mobile-dark-card',
        )}
        pointerEvents="none"
      >
        <ZoffIcon color={theme.text} name="cast" size={castIconSize} />
      </View>
    </View>
  );
}

const castIconSize = 20;
