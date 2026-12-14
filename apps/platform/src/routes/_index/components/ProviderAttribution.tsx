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
      aria-label="Music providers"
      className="mt-6 flex h-10 max-w-full items-center justify-center gap-4"
    >
      {activeProviders.map((provider) => (
        <a
          aria-label={`Open ${providerNames[provider]}`}
          className="hover:bg-theme-surface focus-visible:ring-secondary flex h-10 min-w-0 cursor-pointer items-center rounded-lg px-1.5 transition-colors focus-visible:ring-2 focus-visible:outline-none"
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
  soundcloud: 'h-6 w-22',
  youtube: 'h-7 w-21',
};

const providerNames: Record<SourceType, string> = {
  soundcloud: 'SoundCloud',
  youtube: 'YouTube',
};

const providerURLs: Record<SourceType, string> = {
  soundcloud: 'https://soundcloud.com',
  youtube: 'https://www.youtube.com',
};
