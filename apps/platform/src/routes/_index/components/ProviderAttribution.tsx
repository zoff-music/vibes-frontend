import type { Providers } from '@vibes/models';
import type { SourceType } from '@vibes/shared';
import { ProviderMark } from '@vibes/ui/web';

interface ProviderAttributionProps {
  providers: Providers;
}

export function ProviderAttribution({ providers }: ProviderAttributionProps) {
  const activeProviders = orderedProviders.filter((provider) =>
    providers.includes(provider),
  );

  if (activeProviders.length === 0) {
    return null;
  }

  return (
    <nav
      aria-label="Media providers"
      className="-ml-3 flex h-11 max-w-full items-center gap-3"
    >
      {activeProviders.map((provider) => (
        <a
          aria-label={`Open ${providerNames[provider]}`}
          className="hover:bg-theme-surface focus-visible:ring-secondary pointer-events-auto flex h-11 min-w-0 cursor-pointer items-center rounded-lg transition-colors focus-visible:ring-2 focus-visible:outline-none"
          href={providerURLs[provider]}
          key={provider}
          rel="noreferrer"
          target="_blank"
        >
          <ProviderMark
            provider={provider}
            className={providerMarkSizes[provider]}
          />
        </a>
      ))}
    </nav>
  );
}

const orderedProviders: SourceType[] = ['youtube', 'soundcloud'];

// One row at a fixed height, so switching Music and Watch never moves the page.
const providerMarkSizes: Record<SourceType, string> = {
  soundcloud: 'h-7 w-26',
  youtube: 'h-10 w-30',
};

const providerNames: Record<SourceType, string> = {
  soundcloud: 'SoundCloud',
  youtube: 'YouTube',
};

const providerURLs: Record<SourceType, string> = {
  soundcloud: 'https://soundcloud.com',
  youtube: 'https://www.youtube.com',
};
