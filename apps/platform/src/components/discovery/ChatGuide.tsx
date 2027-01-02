import { DeferredContent } from '@vibes/ui/web';
import { lazy } from 'preact/compat';
import { FeatureSection } from './FeatureSection';

const LazyChatPreview = lazy(() =>
  import('./ChatPreview').then((module) => ({ default: module.ChatPreview })),
);

interface ChatGuideProps {
  watch?: boolean;
  reverse?: boolean;
}

export function ChatGuide({ watch = false, reverse = false }: ChatGuideProps) {
  return (
    <FeatureSection
      id="room-chat"
      title={
        watch
          ? 'For the “wait, watch this” people.'
          : 'Host an online listening party.'
      }
      description={
        watch
          ? 'Chat beside the video. Every add, vote and skip shows up in the conversation, so nobody has to ask what just happened.'
          : 'Pick a theme and ask each friend to add one song. Chat shows who added each track, so you can ask about a favourite or tell the story behind your pick while it plays.'
      }
      note="Turn Chat off in device settings to hide the conversation on your screen."
      link={{
        to: watch ? '/rooms/create?type=watch' : '/rooms/create',
        label: watch ? 'Start a watch party' : 'Start a listening party',
      }}
      reverse={reverse}
    >
      <DeferredContent fallback={<div aria-hidden="true" className="h-121" />}>
        <LazyChatPreview watch={watch} />
      </DeferredContent>
    </FeatureSection>
  );
}
