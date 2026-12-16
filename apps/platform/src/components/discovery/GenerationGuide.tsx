import { DeferredContent } from '@vibes/ui/web';
import { lazy } from 'preact/compat';
import { FeatureSection } from './FeatureSection';

const LazyGeneratedPlaylistDemo = lazy(() =>
  import('../seo/GeneratedPlaylistDemo').then((module) => ({
    default: module.GeneratedPlaylistDemo,
  })),
);

interface GenerationGuideProps {
  watch?: boolean;
  reverse?: boolean;
}

export function GenerationGuide({
  watch = false,
  reverse = false,
}: GenerationGuideProps) {
  return (
    <FeatureSection
      id="ai-playlists"
      title={
        watch ? 'Start a video queue with AI.' : 'Start a playlist with AI.'
      }
      description={
        watch
          ? 'Try “a trip through the solar system”. Zoff suggests YouTube videos for your Watch room. Review the picks, remove any that miss the mark and let friends vote on the rest.'
          : 'Not sure what goes first? Describe a mood or a genre. AI finds a starting queue, then you and your friends take it from there.'
      }
      link={{
        to: watch ? '/?type=watch&mode=ai' : '/?mode=ai',
        label: watch ? 'Try a Watch idea' : 'Generate a playlist',
      }}
      reverse={reverse}
    >
      <DeferredContent
        fallback={<div aria-hidden="true" className="h-125 sm:h-116" />}
      >
        <LazyGeneratedPlaylistDemo watch={watch} />
      </DeferredContent>
    </FeatureSection>
  );
}
