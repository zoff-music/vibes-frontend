import { classNames } from '@vibes/shared';
import {
  NativeButton,
  NativeCard,
  NativeCopy,
  NativeField,
  NativeHeading,
  NativeIconButton,
} from '@vibes/ui/native';
import {
  type ComponentProps,
  forwardRef,
  type PropsWithChildren,
  type ReactNode,
} from 'react';
import {
  ActivityIndicator,
  Platform,
  type TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { MobileControlSurface } from '@/components/mobile-control-surface';
import { ScreenSafeArea } from '@/components/screen-safe-area';
import type { ZoffIconName } from '@/components/zoff-icon';
import { useAppTheme } from '@/hooks/use-app-theme';
import {
  tabletNavigationHeight,
  useTabletLandscapeLayout,
} from '@/hooks/use-tablet-landscape-layout';
import { useControlMaterial } from '@/providers/control-material-provider';

interface ScreenProps extends PropsWithChildren {}

export function Screen({ children }: ScreenProps) {
  const tabletLayout = useTabletLandscapeLayout();
  const reservesTabletNavigation =
    Platform.OS === 'android' && tabletLayout.isTablet;

  return (
    <View className="bg-mobile-background dark:bg-mobile-dark-background flex-1 overflow-hidden">
      <ScreenSafeArea
        edges={['left', 'right']}
        className="z-20 flex-1"
        {...(reservesTabletNavigation && {
          style: {
            paddingTop: tabletNavigationHeight,
          },
        })}
      >
        {children}
      </ScreenSafeArea>
    </View>
  );
}

type CardProps = Omit<ComponentProps<typeof NativeCard>, 'radius'>;

export function Card({ children, ...props }: CardProps) {
  return (
    <NativeCard {...props} radius="large">
      {children}
    </NativeCard>
  );
}

export function ContentColumn({ children }: PropsWithChildren) {
  const { width } = useWindowDimensions();

  return (
    <View
      className={classNames(
        'w-full',
        width >= tabletWidth && 'max-w-5xl self-center',
      )}
    >
      {children}
    </View>
  );
}

export const Heading = NativeHeading;

export const Copy = NativeCopy;

interface SheetHeaderProps {
  title: string;
  closeLabel: string;
  onClose: () => void;
}

export function SheetHeader({ title, closeLabel, onClose }: SheetHeaderProps) {
  return (
    <View className="flex-row items-center justify-between gap-4 px-5 py-4">
      <View className="min-w-0 flex-1">
        <Heading>{title}</Heading>
      </View>
      <IconButton
        accessibilityLabel={closeLabel}
        icon="close"
        onPress={onClose}
      />
    </View>
  );
}

interface ButtonProps {
  accessibilityLabel?: string;
  disabled?: boolean;
  feedback?: boolean;
  icon?: ZoffIconName;
  label: string;
  onIntent?: () => void;
  onPress: () => void;
  tone?: 'primary' | 'secondary' | 'danger';
}

interface IconButtonProps {
  accessibilityLabel: string;
  disabled?: boolean;
  feedback?: boolean;
  icon: ZoffIconName;
  size?: 'default' | 'large';
  onPress: () => void;
}

export function IconButton({
  accessibilityLabel,
  disabled,
  feedback = true,
  icon,
  size = 'default',
  onPress,
}: IconButtonProps) {
  const theme = useAppTheme();
  const glass = useControlMaterial() && !disabled;

  return (
    <MobileControlSurface enabled={glass}>
      <NativeIconButton
        surface={glass ? 'glass' : 'solid'}
        shape="circle"
        accessibilityLabel={accessibilityLabel}
        disabled={disabled}
        icon={icon}
        iconColor={theme.text}
        onPress={onPress}
        pressFeedback={feedback && !glass}
        size={size}
      />
    </MobileControlSurface>
  );
}

export function Button({
  accessibilityLabel,
  disabled,
  feedback = true,
  icon,
  label,
  onIntent,
  onPress,
  tone = 'primary',
}: ButtonProps) {
  const theme = useAppTheme();
  const glass = useControlMaterial() && !disabled;
  let iconColor: string = theme.text;

  if (tone === 'primary') {
    iconColor = '#120b1e';
  }

  if (tone === 'danger') {
    iconColor = theme.danger;
  }

  return (
    <MobileControlSurface enabled={glass} tone={tone}>
      <NativeButton
        surface={glass ? 'glass' : 'solid'}
        shape="pill"
        accessibilityLabel={accessibilityLabel ?? label}
        disabled={disabled}
        icon={icon}
        iconColor={iconColor}
        label={label}
        {...(onIntent && { onIntent })}
        onPress={onPress}
        pressFeedback={feedback && !glass}
        tone={tone}
      />
    </MobileControlSurface>
  );
}

type FieldProps = Omit<ComponentProps<typeof NativeField>, 'shape'>;

export const Field = forwardRef<TextInput, FieldProps>(function Field(
  { ...props },
  ref,
) {
  return <NativeField {...props} shape="pill" ref={ref} />;
});

interface EmptyProps {
  children: ReactNode;
  loading?: boolean;
}

export function Empty({ children, loading }: EmptyProps) {
  const theme = useAppTheme();

  return (
    <View className="flex-1 items-center justify-center gap-3">
      {loading && <ActivityIndicator color={theme.accent} />}
      <Copy muted>{children}</Copy>
    </View>
  );
}

const tabletWidth = 768;
