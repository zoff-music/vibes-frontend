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
      className="flex min-h-26 max-w-full flex-col items-center gap-2 sm:min-h-12 sm:flex-row sm:gap-3"
    >
      {activeProviders.map((provider) => (
        <a
          aria-label={`Open ${providerNames[provider]}`}
          className="hover:bg-theme-surface focus-visible:ring-secondary flex min-h-12 min-w-0 cursor-pointer items-center rounded-xl px-1 transition-colors focus-visible:ring-2 focus-visible:outline-none"
          href={providerURLs[provider]}
          key={provider}
          rel="noreferrer"
          target="_blank"
        >
          <ProviderMark provider={provider} />
        </a>
      ))}
    </nav>
  );
}

const orderedProviders: SourceType[] = ['youtube', 'soundcloud'];

const providerNames: Record<SourceType, string> = {
  soundcloud: 'SoundCloud',
  youtube: 'YouTube',
};

const providerURLs: Record<SourceType, string> = {
  soundcloud: 'https://soundcloud.com',
  youtube: 'https://www.youtube.com',
};
