import type { SourceType } from '@vibes/shared';
import {
  type ProviderMarkAppearance,
  type ProviderSvgIconProps,
  SoundCloudIcon,
  YouTubeIcon,
} from '../icons';

interface ProviderIconProps extends ProviderSvgIconProps {
  appearance?: ProviderMarkAppearance;
  provider: SourceType;
}

export function ProviderIcon({ provider, ...props }: ProviderIconProps) {
  return (
    <>
      {provider === 'soundcloud' && <SoundCloudIcon {...props} />}
      {provider === 'youtube' && <YouTubeIcon {...props} />}
    </>
  );
}
