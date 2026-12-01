import { classNames, type SourceType } from '@vibes/shared';
import { getProviderDisplayName } from '../../shared';
import soundCloudDark from '../assets/providers/soundcloud-wordmark-dark.webp?no-inline';
import soundCloudLight from '../assets/providers/soundcloud-wordmark-light.webp?no-inline';
import youTubeDark from '../assets/providers/youtube-wordmark-dark.png?no-inline';
import youTubeLight from '../assets/providers/youtube-wordmark-light.png?no-inline';

interface ProviderMarkProps {
  className?: string;
  provider: SourceType;
}

export function ProviderMark({ className = '', provider }: ProviderMarkProps) {
  const marks = providerMarks[provider];
  const dimensions = provider === 'youtube' ? 'h-12 w-36' : 'h-10 w-36';

  return (
    <>
      <span className="sr-only">{getProviderDisplayName(provider)}</span>
      <picture className="contents">
        <img
          alt=""
          className={classNames(
            'provider-mark-light shrink-0 object-contain',
            className || dimensions,
          )}
          src={marks.light}
          loading="lazy"
          decoding="async"
          width={marks.width}
          height={marks.height}
        />
      </picture>
      <picture className="contents">
        <img
          alt=""
          className={classNames(
            'provider-mark-dark shrink-0 object-contain',
            className || dimensions,
          )}
          src={marks.dark}
          loading="lazy"
          decoding="async"
          width={marks.width}
          height={marks.height}
        />
      </picture>
    </>
  );
}

const providerMarks: Record<
  SourceType,
  {
    dark: string;
    light: string;
    width: number;
    height: number;
  }
> = {
  soundcloud: {
    dark: soundCloudDark,
    light: soundCloudLight,
    width: 376,
    height: 94,
  },
  youtube: {
    dark: youTubeDark,
    light: youTubeLight,
    width: 1705,
    height: 573,
  },
};
