import { classNames, type SourceType } from '@vibes/shared';
import { getProviderDisplayName } from '../../shared';
import { ProviderIcon } from './ProviderIcon';
import { Tooltip } from './Tooltip';

interface ProviderAttributionMarkProps {
  provider: SourceType;
  title: string;
  href?: string | null;
  className?: string;
}

/**
 * Per-item provider attribution. The mark renders at 24px height
 * inside a zone whose own padding reserves 24px of clear space on every side,
 * the icon height, which is stricter than half the icon's width. Callers
 * place the zone so only empty surface sits inside that padding, and may use
 * negative margins to let it overlap empty container padding.
 */
export function ProviderAttributionMark({
  provider,
  title,
  href,
  className,
}: ProviderAttributionMarkProps) {
  const providerName = getProviderDisplayName(provider);
  const zone = classNames(
    'text-theme inline-flex shrink-0 items-center justify-center p-6',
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
        <ProviderIcon className="h-6 w-12" provider={provider} />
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
        className="text-theme hover:bg-theme focus-visible:ring-secondary/40 inline-flex shrink-0 cursor-pointer items-center justify-center rounded-xl p-6 transition-colors focus-visible:ring-2 focus-visible:outline-hidden focus-visible:ring-inset"
        aria-label={`Open ${title} on ${providerName}`}
        data-provider-clearspace={provider}
      >
        <ProviderIcon className="h-6 w-12" provider={provider} />
      </a>
    </Tooltip>
  );
}
