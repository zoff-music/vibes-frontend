import { DeferredContent } from '@vibes/ui/web';
import { lazy, memo } from 'preact/compat';
import { LiveRoomDemoPlaceholder } from '../seo/LiveRoomDemoPlaceholder';
import { GuideLink } from './FeatureSection';

const LazyLiveRoomDemo = lazy(() =>
  import('../seo/LiveRoomDemo').then((module) => ({
    default: module.LiveRoomDemo,
  })),
);

interface RoomDemoSectionProps {
  watch?: boolean;
}

// The homepage's full-width look inside a real room.
// An input change or an outgoing route's pending state must not remeasure
// the example queue. It owns its timers and local playback state.
export const RoomDemoSection = memo(function RoomDemoSection({
  watch = false,
}: RoomDemoSectionProps) {
  return (
    <section
      id="inside-a-room"
      aria-labelledby="inside-a-room-heading"
      className="scroll-mt-16 py-12 sm:py-16"
    >
      <div className="grid items-start gap-4 lg:grid-cols-5 lg:gap-14">
        <div className="min-w-0 lg:col-span-3">
          <h2
            id="inside-a-room-heading"
            className="font-pixel text-2xl leading-tight tracking-tight text-balance normal-case sm:text-4xl"
          >
            {watch ? 'One video, every screen.' : 'One queue, every screen.'}
          </h2>
        </div>
        <div id="voting" className="min-w-0 scroll-mt-16 lg:col-span-2">
          <p className="text-theme-muted max-w-xl leading-relaxed text-pretty sm:text-lg">
            {watch
              ? 'Everyone opens the same link and watches the same YouTube video at the same moment. Add videos, vote on what plays next and chat, on any screen.'
              : 'Everyone opens the same link and hears the same song at the same moment. Add from YouTube and SoundCloud, vote on what plays next, on any screen.'}
          </p>
          <GuideLink to={watch ? '/discovery/watching' : '/discovery/queue'}>
            {watch
              ? 'How to watch YouTube together'
              : 'How the shared queue works'}
          </GuideLink>
        </div>
      </div>
      <div className="mx-auto mt-10 max-w-5xl min-w-0">
        <DeferredContent fallback={<LiveRoomDemoPlaceholder />}>
          <LazyLiveRoomDemo watch={watch} />
        </DeferredContent>
      </div>
    </section>
  );
});
