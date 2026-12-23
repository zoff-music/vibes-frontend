import { classNames } from '@vibes/shared';
import { NativePressable as Pressable } from '@vibes/ui/native';
import { ZoffIcon } from '@/components/zoff-icon';
import { useAppTheme } from '@/hooks/use-app-theme';

interface GenerationToggleProps {
  active: boolean;
  disabled: boolean;
  inset?: boolean;
  label: string;
  onPress: () => void;
}

export function GenerationToggle({
  active,
  disabled,
  inset = false,
  label,
  onPress,
}: GenerationToggleProps) {
  const theme = useAppTheme();
  return (
    <Pressable
      accessibilityLabel={active ? 'Turn off AI mode' : label}
      accessibilityRole="switch"
      accessibilityState={{ checked: active, disabled }}
      disabled={disabled}
      className={classNames(
        'shrink-0 items-center justify-center rounded-full border active:opacity-70',
        inset ? 'size-touch' : 'size-13',
        active
          ? 'border-accent bg-accent'
          : 'border-mobile-border bg-mobile-card dark:border-mobile-dark-border dark:bg-mobile-dark-card',
        disabled && 'opacity-40',
      )}
      onPress={onPress}
    >
      <ZoffIcon
        color={active ? '#120b1e' : theme.text}
        name="sparkles"
        size={inset ? 18 : 22}
      />
    </Pressable>
  );
}
