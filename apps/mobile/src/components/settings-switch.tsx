import { Switch, Text, View } from 'react-native';
import { Copy } from '@/components/native';
import { useAppTheme } from '@/hooks/use-app-theme';

interface SettingsSwitchProps {
  description: string;
  disabled?: boolean;
  label: string;
  onValueChange: (value: boolean) => void;
  value: boolean;
}

export function SettingsSwitch({
  description,
  disabled = false,
  label,
  onValueChange,
  value,
}: SettingsSwitchProps) {
  const theme = useAppTheme();

  return (
    <View className="min-h-16 flex-row items-center justify-between gap-4 py-1">
      <View className="min-w-0 flex-1 gap-1">
        <Text className="font-heading text-mobile-text dark:text-mobile-dark-text text-base">
          {label}
        </Text>
        <Copy muted>{description}</Copy>
      </View>
      <Switch
        accessibilityLabel={label}
        accessibilityHint={description}
        hitSlop={8}
        disabled={disabled}
        ios_backgroundColor={theme.surface}
        trackColor={{ false: theme.surface, true: theme.accent }}
        value={value}
        onValueChange={onValueChange}
      />
    </View>
  );
}
