import { ArrowRightIcon, Button } from '@vibes/ui/web';
import { RoomDemoSection } from '../../../components/discovery/RoomDemoSection';
import { HomeFeatures } from '../../../components/home/HomeFeatures';
import { musicFeatures } from '../../../seo/pages/home';
import { CommunityStats } from './CommunityStats';
import { HowItWorks } from './HowItWorks';

interface ProductIntroductionProps {
  onGeneratePlaylist: () => void;
}

export function ProductIntroduction({
  onGeneratePlaylist,
}: ProductIntroductionProps) {
  return (
    <div className="product-content text-theme mx-auto w-full max-w-6xl">
      <CommunityStats />
      <HowItWorks />
      {/* Below the fold everywhere; first paint does not need its styles. */}
      <div data-critical="defer">
        <RoomDemoSection />
        <HomeFeatures features={musicFeatures} />
        <section
          id="ai-playlists"
          aria-labelledby="home-generation-heading"
          className="border-theme bg-theme-surface relative overflow-hidden rounded-3xl border p-6 shadow-xs sm:p-8 lg:p-10"
        >
          <div
            aria-hidden="true"
            className="via-primary/40 pointer-events-none absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent to-transparent"
          />
          <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="font-pixel text-2xs tracking-label dark:text-primary mb-2 text-pink-700">
                AI PLAYLIST STARTER
              </p>
              <h2
                id="home-generation-heading"
                className="font-pixel text-2xl tracking-tight normal-case sm:text-3xl"
              >
                Have a mood, not a playlist?
              </h2>
              <p className="text-theme-muted mt-2.5 max-w-xl text-sm leading-relaxed sm:text-base">
                Describe it, and AI finds the first songs. Everyone takes it
                from there.
              </p>
            </div>
            <Button
              onClick={onGeneratePlaylist}
              variant="primary"
              className="min-h-11 shrink-0 gap-2.5 rounded-xl px-5"
            >
              Start with an idea
              <ArrowRightIcon aria-hidden="true" className="size-4" />
            </Button>
          </div>
        </section>
      </div>
    </div>
  );
}
