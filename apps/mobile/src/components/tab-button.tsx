import { classNames } from '@vibes/shared';
import { NativePressable as Pressable } from '@vibes/ui/native';
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

interface TabButtonProps {
  children?: ReactNode;
  className?: string;
  count?: number;
  label: string;
  onPress: () => void;
  selected: boolean;
  tone?: 'accent' | 'surface';
  variant?: 'pill' | 'segment';
}

export function TabButton({
  children,
  className,
  count,
  label,
  onPress,
  selected,
  tone = 'accent',
  variant = 'pill',
}: TabButtonProps) {
  if (variant === 'segment') {
    return (
      <Pressable
        accessibilityLabel={count !== undefined ? `${label}, ${count}` : label}
        accessibilityRole="tab"
        accessibilityState={{ selected }}
        onPress={onPress}
        className={classNames(
          'min-h-touch min-w-0 flex-1 flex-row items-center justify-center gap-1.5 rounded-full border px-2.5 py-1.5 active:opacity-75',
          selected &&
            'border-mobile-border bg-mobile-card dark:border-mobile-dark-border dark:bg-mobile-dark-surface',
          !selected && 'border-transparent bg-transparent',
          className,
        )}
      >
        <Text
          numberOfLines={1}
          className={classNames(
            'font-heading min-w-0 shrink text-sm',
            selected
              ? 'text-mobile-text dark:text-mobile-dark-text font-bold'
              : 'text-mobile-muted dark:text-mobile-dark-muted',
          )}
        >
          {label}
        </Text>
        {count !== undefined && (
          <View
            className={classNames(
              'rounded-full px-1.5 py-0.5',
              selected
                ? 'bg-primary/15'
                : 'bg-mobile-background/70 dark:bg-mobile-dark-background/70',
            )}
          >
            <Text
              numberOfLines={1}
              className={classNames(
                'font-heading text-xs',
                selected
                  ? 'text-mobile-text dark:text-mobile-dark-text font-bold'
                  : 'text-mobile-muted dark:text-mobile-dark-muted',
              )}
            >
              {count}
            </Text>
          </View>
        )}
      </Pressable>
    );
  }

  return (
    <Pressable
      accessibilityLabel={count !== undefined ? `${label}, ${count}` : label}
      accessibilityRole="tab"
      accessibilityState={{ selected }}
      onPress={onPress}
      className={classNames(
        'min-h-13 flex-1 flex-row items-center justify-center gap-2 rounded-full border active:border-accent active:bg-accent/30 active:opacity-80',
        !children && 'px-4 py-3',
        Boolean(children) && 'h-14 px-2 py-0',
        selected && tone === 'accent' && 'border-accent bg-accent',
        selected && tone === 'surface' && 'border-accent bg-accent/15',
        !selected &&
          'border-mobile-border bg-mobile-card dark:border-mobile-dark-border dark:bg-mobile-dark-card',
        className,
      )}
    >
      {!children && (
        <Text
          className={classNames(
            'font-heading text-lg',
            selected && tone === 'accent'
              ? 'text-mobile-dark-background'
              : 'text-mobile-text dark:text-mobile-dark-text',
          )}
        >
          {label}
        </Text>
      )}
      {!children && count !== undefined && (
        <Text
          className={classNames(
            'font-heading text-lg',
            selected && tone === 'accent'
              ? 'text-mobile-dark-background'
              : 'text-mobile-text dark:text-mobile-dark-text',
          )}
        >
          {count}
        </Text>
      )}
      {children}
    </Pressable>
  );
}
