import { classNames } from '@vibes/shared';
import { NativePressable as Pressable } from '@vibes/ui/native';
import type { ReactNode } from 'react';
import { Text } from 'react-native';

interface TabButtonProps {
  children?: ReactNode;
  className?: string;
  count?: number;
  label: string;
  onPress: () => void;
  selected: boolean;
  tone?: 'accent' | 'surface';
}

export function TabButton({
  children,
  className,
  count,
  label,
  onPress,
  selected,
  tone = 'accent',
}: TabButtonProps) {
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="tab"
      accessibilityState={{ selected }}
      onPress={onPress}
      className={classNames(
        'min-h-13 flex-1 flex-row items-center justify-center gap-2 rounded-full border active:scale-95 active:border-accent active:bg-accent/30 active:opacity-80',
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
            selected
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
            selected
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
