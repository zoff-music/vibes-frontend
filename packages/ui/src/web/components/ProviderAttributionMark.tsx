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
  variant?: 'icon' | 'text';
}

/**
 * Per-item provider attribution. The icon variant renders the YouTube icon at
 * 24px (or 28px on TV/Cast) inside a zone whose padding reserves at least one
 * full play-triangle height of clear space on every side (12px > 10.3px at
 * 24px; 16px > 12px at 28px), with SoundCloud at an optically balanced width
 * above its 24px minimum. The text variant renders a compact, non-invasive
 * provider name for dense queue lists.
 */
export function ProviderAttributionMark({
  appearance = 'auto',
  className,
  href,
  provider,
  size = 'default',
  title,
  variant = 'icon',
}: ProviderAttributionMarkProps) {
  const providerName = getProviderDisplayName(provider);

  if (variant === 'text') {
    const textSizeClass = size === 'lg' ? 'text-caption' : 'text-2xs';

    if (!href) {
      return (
        <span
          className={classNames(
            'text-theme-subtle font-body inline-flex shrink-0 items-center px-1 py-0.5 leading-none font-normal whitespace-nowrap',
            textSizeClass,
            className,
          )}
          data-provider-clearspace={provider}
        >
          {providerName}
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
            'text-theme-subtle hover:text-theme focus-visible:ring-current font-body inline-flex min-h-6 min-w-6 shrink-0 cursor-pointer items-center justify-center rounded px-1 leading-none font-normal whitespace-nowrap transition-colors hover:underline focus-visible:ring-2 focus-visible:outline-hidden focus-visible:ring-inset',
            textSizeClass,
          )}
          aria-label={`Open ${title} on ${providerName}`}
          data-provider-clearspace={provider}
        >
          {providerName}
        </a>
      </Tooltip>
    );
  }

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
