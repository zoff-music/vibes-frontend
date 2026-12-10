import { useLoaderData } from '@kasperrt/smolter/preact';
import { Accordion } from '@vibes/ui/web';
import { ExploreZoff } from '../../components/discovery/ExploreZoff';
import { GuideLink } from '../../components/discovery/FeatureSection';
import { SitePage } from '../../components/layout/SitePage';
import { page } from '../../seo/pages/apps';
import { AppsHeroPreview } from './components/AppsHeroPreview';
import { DesktopDownloads } from './components/DesktopDownloads';
import { DownloadHero } from './components/DownloadHero';
import { MobileShowcase } from './components/MobileShowcase';
import { RemotePreview } from './components/RemotePreview';
import { TvShowcase } from './components/TvShowcase';
import { useDetectedSystem } from './hooks/useDetectedSystem';
import type { loader } from './loader';

export { clientLoader } from './clientLoader';
export { loader } from './loader';
export { meta } from './meta';

const platformAnchors = [
  { href: '#desktop-downloads', label: 'Desktop' },
  { href: '#mobile-apps', label: 'Mobile & iPad' },
  { href: '#tv-and-cast', label: 'TV & Cast' },
  { href: '#remote', label: 'Remote' },
];

export default function Guide() {
  const data = useLoaderData<typeof loader>();
  const { system, appleSilicon } = useDetectedSystem(data.system);

  return (
    <SitePage>
      <article aria-labelledby="page-heading">
        <header className="pt-8 pb-12 sm:pt-12 sm:pb-16">
          <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="min-w-0 lg:col-span-5">
              <p className="border-theme bg-theme-surface text-theme-muted inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium">
                <span
                  aria-hidden="true"
                  className="bg-primary size-1.5 rounded-full"
                />
                Apps &amp; devices
              </p>
              <h1
                id="page-heading"
                className="font-pixel mt-4 text-4xl leading-[1.08] tracking-tight normal-case sm:text-5xl"
              >
                {page.heading}
              </h1>
              <p className="text-theme-muted mt-4 max-w-lg text-base leading-relaxed sm:text-lg">
                {page.introduction}
              </p>

              <DownloadHero
                system={system}
                appleSilicon={appleSilicon}
                version={data.version}
              />

              <p className="text-theme-subtle mt-3 text-xs">
                Always free · No account needed
              </p>

              <nav
                aria-label="Jump to platform"
                className="border-theme mt-6 flex flex-wrap gap-x-5 gap-y-2 border-t pt-4 text-xs font-medium"
              >
                {platformAnchors.map((anchor) => (
                  <a
                    key={anchor.href}
                    href={anchor.href}
                    className="text-theme-muted hover:text-theme focus-visible:ring-secondary rounded transition-colors focus-visible:ring-2 focus-visible:outline-none"
                  >
                    {anchor.label}
                  </a>
                ))}
              </nav>
            </div>

            <div className="min-w-0 lg:col-span-7">
              <AppsHeroPreview />
            </div>
          </div>
        </header>

        <DesktopDownloads
          system={system}
          appleSilicon={appleSilicon}
          version={data.version}
        />

        <MobileShowcase system={system} />

        <TvShowcase />

        <RemotePreview showAppsLink={false} />

        <section
          aria-labelledby="guide-questions-heading"
          className="border-theme grid gap-8 border-t py-14 sm:py-18 lg:grid-cols-5 lg:gap-12"
        >
          <div className="lg:col-span-2">
            <p className="text-theme-muted mb-2 text-xs font-semibold tracking-wider uppercase">
              Questions
            </p>
            <h2
              id="guide-questions-heading"
              className="font-pixel text-3xl tracking-tight normal-case sm:text-4xl"
            >
              Common questions
            </h2>
            <GuideLink to="/faq">All questions</GuideLink>
          </div>
          <div className="border-theme bg-theme-surface min-w-0 overflow-hidden rounded-2xl border lg:col-span-3">
            {page.sections.slice(2).map((section) => (
              <Accordion
                key={section.title}
                variant="row"
                title={
                  <h3 className="text-theme font-sans text-sm font-medium tracking-normal normal-case">
                    {section.title}
                  </h3>
                }
              >
                <p className="text-theme-muted max-w-3xl text-sm leading-relaxed">
                  {section.body}
                </p>
              </Accordion>
            ))}
          </div>
        </section>
      </article>
      <ExploreZoff currentSlug={page.slug} />
    </SitePage>
  );
}

export { viewTransition } from '../../utils/viewTransition';
