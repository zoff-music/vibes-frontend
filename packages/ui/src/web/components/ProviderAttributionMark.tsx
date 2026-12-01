import { classNames, type SourceType } from '@vibes/shared';
import { getProviderDisplayName } from '../../shared';
import type { ProviderMarkAppearance } from '../icons';
import { ProviderIcon } from './ProviderIcon';
import { Tooltip } from './Tooltip';

interface ProviderAttributionMarkProps {
  appearance?: ProviderMarkAppearance;
  className?: string;
  href?: string | null;
  provider: SourceType;
  size?: 'default' | 'lg';
  title: string;
}

/**
 * Per-item provider attribution. The YouTube icon renders at 24px (or 28px
 * on TV/Cast) inside a zone whose padding reserves at least one full play-
 * triangle height of clear space on every side (12px > 10.3px at 24px;
 * 16px > 12px at 28px). SoundCloud renders at an optically balanced width
 * above its 24px minimum inside the same aligned zone.
 */
export function ProviderAttributionMark({
  appearance = 'auto',
  className,
  href,
  provider,
  size = 'default',
  title,
}: ProviderAttributionMarkProps) {
  const providerName = getProviderDisplayName(provider);
  const paddingClass = size === 'lg' ? 'p-4' : 'p-3';
  const minZoneClass =
    size === 'lg' ? 'min-h-15 min-w-20' : 'min-h-12 min-w-16';
  const iconClass =
    provider === 'youtube'
      ? size === 'lg'
        ? 'h-7 w-10'
        : 'h-6 w-[34px]'
      : size === 'lg'
        ? 'h-6 w-[53px]'
        : 'h-5 w-11';
  const zone = classNames(
    'text-theme inline-flex shrink-0 items-center justify-center',
    minZoneClass,
    paddingClass,
    className,
  );

  if (!href) {
    return (
      <span
        role="img"
        aria-label={providerName}
        className={zone}
        data-provider-clearspace={provider}
      >
        <ProviderIcon
          appearance={appearance}
          className={iconClass}
          provider={provider}
        />
      </span>
    );
  }

  return (
    <Tooltip
      align="end"
      className={classNames('inline-flex shrink-0', className)}
      content={`Open on ${providerName}`}
    >
      <a
        href={href}
        target="_blank"
        rel="noreferrer"
        className={classNames(
          'text-theme hover:bg-theme focus-visible:ring-secondary/40 inline-flex shrink-0 cursor-pointer items-center justify-center rounded-xl transition-colors focus-visible:ring-2 focus-visible:outline-hidden focus-visible:ring-inset',
          minZoneClass,
          paddingClass,
        )}
        aria-label={`Open ${title} on ${providerName}`}
        data-provider-clearspace={provider}
      >
        <ProviderIcon
          appearance={appearance}
          className={iconClass}
          provider={provider}
        />
      </a>
    </Tooltip>
  );
}
