import { palette } from '@/constants/theme';
import { useCoverTint } from '@/providers/cover-tint-provider';
import { useThemePreference } from '@/providers/theme-provider';

export function useAppTheme() {
  const [{ resolvedScheme }] = useThemePreference();
  const [{ adaptivePalette }] = useCoverTint();

  return adaptivePalette ?? palette[resolvedScheme];
}
