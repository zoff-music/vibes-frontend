import { classNames } from '@vibes/shared';

import {
  forwardRef,
  type PropsWithChildren,
  type ReactNode,
  useState,
} from 'react';

import {
  type ImageSourcePropType,
  Platform,
  Text,
  TextInput,
  type TextInputProps,
  View,
} from 'react-native';
import QRCode from 'react-native-qrcode-svg';

import { type ZoffIconName, zoffIconDefinitions } from '../../shared';
import { NativeIcon } from '../icons/NativeIcon';
import { NativePressable as Pressable } from './NativePressable';

export type NativeControlSize = 'default' | 'large';

export type NativeControlTone = 'primary' | 'secondary' | 'danger';

const controlBorder = 'border-native-border dark:border-native-dark-border';
const focusBorder = 'border-native-focus dark:border-native-dark-focus';
const controlSurface = 'bg-native-surface dark:bg-native-dark-surface';

interface NativeCardProps extends PropsWithChildren {
  className?: string;
  radius?: 'default' | 'large';
  size?: NativeControlSize;
}

export function NativeCard({
  children,
  className,
  radius = 'default',
  size = 'default',
}: NativeCardProps) {
  return (
    <View
      className={classNames(
        'border-native-border bg-native-card/95 dark:border-native-dark-border dark:bg-native-dark-card/95',
        size === 'default' && 'gap-4 border p-4',
        size === 'default' && radius === 'default' && 'rounded-2xl',
        size === 'large' && 'gap-8 border-2 p-10',
        (size === 'large' || radius === 'large') && 'rounded-3xl',
        className,
      )}
    >
      {children}
    </View>
  );
}

interface NativeCopyProps extends PropsWithChildren {
  muted?: boolean;
  size?: NativeControlSize;
}

export function NativeCopy({
  children,
  muted = false,
  size = 'default',
}: NativeCopyProps) {
  return (
    <Text
      className={classNames(
        'font-heading',
        size === 'default' && 'text-sm leading-5',
        size === 'large' && 'text-xl leading-7',
        muted && 'text-native-muted dark:text-native-dark-muted',
        !muted && 'text-native-text dark:text-native-dark-text',
      )}
    >
      {children}
    </Text>
  );
}

interface NativeHeadingProps extends PropsWithChildren {
  size?: NativeControlSize;
}

export function NativeHeading({
  children,
  size = 'default',
}: NativeHeadingProps) {
  return (
    <Text
      accessibilityRole="header"
      className={classNames(
        'font-heading',
        'text-native-text dark:text-native-dark-text',
        size === 'default' && 'text-3xl',
        size === 'large' && 'text-5xl',
      )}
    >
      {children}
    </Text>
  );
}

interface NativeButtonProps extends PropsWithChildren {
  surface?: 'solid' | 'glass';
  shape?: 'rounded' | 'pill';
  accessibilityLabel?: string;
  className?: string;
  disabled?: boolean;
  /** Leaves the button out of directional focus, e.g. while covered. */
  focusable?: boolean;
  icon?: ZoffIconName;
  iconColor?: string;
  label?: string;
  onIntent?: () => void;
  onPress: () => void;
  pressFeedback?: boolean;
  preferred?: boolean;
  selected?: boolean;
  size?: NativeControlSize | 'compact';
  tone?: NativeControlTone;
}

export function NativeButton({
  surface = 'solid',
  shape = 'rounded',
  accessibilityLabel,
  children,
  className,
  disabled = false,
  focusable = true,
  icon,
  iconColor,
  label,
  onIntent,
  onPress,
  pressFeedback = false,
  preferred = false,
  selected = false,
  size = 'default',
  tone = 'primary',
}: NativeButtonProps) {
  const [focused, setFocused] = useState(false);
  const resolvedAccessibilityLabel = accessibilityLabel ?? label;
  let resolvedIconColor = iconColor ?? '#e8dff5';

  if (tone === 'primary' && !iconColor) resolvedIconColor = '#120b1e';

  if (tone === 'danger' && !iconColor) resolvedIconColor = '#d91465';

  return (
    <Pressable
      {...(resolvedAccessibilityLabel && {
        accessibilityLabel: resolvedAccessibilityLabel,
      })}
      accessibilityRole="button"
      accessibilityState={{
        selected,
        disabled,
      }}
      className={classNames(
        'flex-row items-center justify-center',
        size === 'large' || Platform.isTV ? 'border-2' : 'border',
        surface === 'solid' && 'active:opacity-70',
        surface === 'glass' && 'bg-transparent',
        pressFeedback && 'active:opacity-75',
        size === 'compact' && 'min-h-12 gap-2 px-3',
        size === 'default' && 'min-h-13 gap-2',
        size === 'default' && !label && !children && 'w-13',
        size === 'default' &&
          Boolean(label || children) &&
          (shape === 'pill' ? 'px-6' : 'px-4'),
        shape === 'pill' && 'rounded-full',
        shape === 'rounded' && size !== 'large' && 'rounded-xl',
        size === 'large' && 'min-h-24 gap-5 px-10 py-5',
        shape === 'rounded' && size === 'large' && 'rounded-2xl',
        surface === 'solid' &&
          (tone === 'primary' ? 'bg-primary' : controlSurface),
        focused && focusBorder,
        !focused && surface === 'glass' && 'border-transparent',
        !focused &&
          surface === 'solid' &&
          tone === 'primary' &&
          (selected ? 'border-accent' : 'border-primary'),
        !focused && surface === 'solid' && tone === 'danger' && 'border-error',
        !focused &&
          surface === 'solid' &&
          tone === 'secondary' &&
          (selected ? 'border-accent' : controlBorder),
        disabled && 'opacity-40',
        className,
      )}
      disabled={disabled}
      {...(!focusable && { focusable: false })}
      hasTVPreferredFocus={preferred}
      onBlur={() => setFocused(false)}
      onFocus={() => {
        setFocused(true);
        if (!disabled) onIntent?.();
      }}
      {...(!disabled && onIntent && { onPressIn: onIntent })}
      onPress={onPress}
      {...(focused && {
        style: focusedControlStyle,
      })}
    >
      {icon && (
        <NativeIcon
          color={resolvedIconColor}
          definition={zoffIconDefinitions[icon]}
          size={size === 'large' ? largeIconSize : defaultIconSize}
        />
      )}
      {children}
      {label && (
        <Text
          className={classNames(
            'font-heading',
            size !== 'large' && (shape === 'pill' ? 'text-lg' : 'text-base'),
            size === 'large' && 'text-2xl',
            tone === 'primary' && 'text-native-dark-background',
            tone === 'danger' && 'text-error',
            tone === 'secondary' &&
              'text-native-text dark:text-native-dark-text',
          )}
        >
          {label}
        </Text>
      )}
    </Pressable>
  );
}

interface NativeFieldProps
  extends Pick<
    TextInputProps,
    | 'autoCapitalize'
    | 'autoComplete'
    | 'autoCorrect'
    | 'returnKeyType'
    | 'submitBehavior'
  > {
  shape?: 'rounded' | 'pill';
  accessibilityLabel?: string;
  editable?: boolean;
  maxLength?: number;
  multiline?: boolean;
  numberOfLines?: number;
  onChangeText: (value: string) => void;
  onFocus?: () => void;
  onBlur?: () => void;
  onSubmitEditing?: () => void;
  placeholder: string;
  preferred?: boolean;
  secureTextEntry?: boolean;
  size?: NativeControlSize;
  testID?: string;
  trailingAction?: ReactNode;
  value: string;
  wrapperClassName?: string;
}

interface NativeIconButtonProps {
  surface?: 'solid' | 'glass';
  shape?: 'rounded' | 'circle';
  accessibilityLabel: string;
  disabled?: boolean;
  icon: ZoffIconName;
  iconColor?: string;
  onPress: () => void;
  pressFeedback?: boolean;
  size?: NativeControlSize;
}

export function NativeIconButton({
  surface = 'solid',
  shape = 'rounded',
  accessibilityLabel,
  disabled = false,
  icon,
  iconColor = '#e8dff5',
  onPress,
  pressFeedback = false,
  size = 'default',
}: NativeIconButtonProps) {
  const [focused, setFocused] = useState(false);

  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      className={classNames(
        'items-center justify-center border',
        surface === 'solid' && controlSurface,
        surface === 'solid' && 'active:opacity-70',
        surface === 'glass' && 'bg-transparent',
        !focused &&
          (surface === 'solid' ? controlBorder : 'border-transparent'),
        focused && focusBorder,
        pressFeedback && 'active:opacity-75',
        size === 'default' && 'size-13',
        shape === 'circle' && 'rounded-full',
        shape === 'rounded' && size === 'default' && 'rounded-xl',
        size === 'large' && 'size-24 border-2',
        shape === 'rounded' && size === 'large' && 'rounded-2xl',
        disabled && 'opacity-40',
      )}
      disabled={disabled}
      onBlur={() => setFocused(false)}
      onFocus={() => setFocused(true)}
      onPress={onPress}
      {...(focused && {
        style: focusedControlStyle,
      })}
    >
      <NativeIcon
        color={iconColor}
        definition={zoffIconDefinitions[icon]}
        size={size === 'large' ? largeIconSize : defaultIconSize}
      />
    </Pressable>
  );
}

export const NativeField = forwardRef<TextInput, NativeFieldProps>(
  function NativeField(
    {
      shape = 'rounded',
      accessibilityLabel,
      autoCorrect = false,
      onBlur,
      onFocus,
      preferred = false,
      returnKeyType,
      size = 'default',
      trailingAction,
      wrapperClassName,
      ...props
    },
    ref,
  ) {
    const [focused, setFocused] = useState(false);
    return (
      <View
        className={classNames(
          'flex-row items-center',
          controlSurface,
          focused ? focusBorder : controlBorder,
          size === 'large' || Platform.isTV ? 'border-2' : 'border',
          size === 'large' ? 'min-h-24' : 'min-h-13',
          shape === 'rounded' &&
            (size === 'large' ? 'rounded-2xl' : 'rounded-xl'),
          shape === 'pill' &&
            (props.multiline ? 'rounded-3xl' : 'rounded-full'),
          wrapperClassName,
        )}
      >
        <TextInput
          {...props}
          ref={ref}
          accessibilityLabel={accessibilityLabel ?? props.placeholder}
          autoCorrect={autoCorrect}
          {...(preferred && { hasTVPreferredFocus: true })}
          onFocus={() => {
            setFocused(true);
            onFocus?.();
          }}
          onBlur={() => {
            setFocused(false);
            onBlur?.();
          }}
          returnKeyType={
            returnKeyType ?? (props.onSubmitEditing ? 'go' : 'done')
          }
          textAlignVertical={props.multiline ? 'top' : 'center'}
          className={classNames(
            'min-w-0 flex-1 self-stretch font-heading',
            'text-native-text placeholder:text-native-muted dark:text-native-dark-text dark:placeholder:text-native-dark-muted',
            size === 'default' && 'pt-2 pb-3.5',
            size === 'default' && shape === 'rounded' && 'pl-4 pr-4 text-base',
            size === 'default' && shape === 'pill' && 'pl-5 text-lg',
            size === 'default' &&
              shape === 'pill' &&
              (trailingAction ? 'pr-2' : 'pr-5'),
            size === 'large' && 'pl-8 pr-8 pt-4 pb-6 text-3xl',
          )}
        />

        {trailingAction && (
          <View className="shrink-0 py-1 pr-1">{trailingAction}</View>
        )}
      </View>
    );
  },
);

interface NativeQrCodeProps {
  logo?: ImageSourcePropType;
  size: number;
  value: string;
}

export function NativeQrCode({ logo, size, value }: NativeQrCodeProps) {
  return (
    <View className="rounded-2xl bg-white p-2">
      <QRCode
        backgroundColor="#ffffff"
        color="#000000"
        ecl="H"
        {...(logo && {
          logo,
        })}
        logoBackgroundColor="#120b1e"
        logoBorderRadius={8}
        logoMargin={3}
        logoSize={size * qrLogoRatio}
        size={size}
        value={value}
      />
    </View>
  );
}

const defaultIconSize = 18;

const largeIconSize = 28;

const qrLogoRatio = 0.3;
const focusedControlStyle = {
  transform: [
    {
      scale: 1.04,
    },
  ],
};
