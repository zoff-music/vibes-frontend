import { Link } from '@kasperrt/smolter/preact';
import { DeferredContent } from '@vibes/ui/web';
import { lazy } from 'preact/compat';
import { FeatureSection } from '../../../components/discovery/FeatureSection';
import { followSiteLink } from '../../../utils/siteNavigation';

const LazyRemotePlayerDemo = lazy(() =>
  import('./RemotePlayerDemo').then((module) => ({
    default: module.RemotePlayerDemo,
  })),
);

export function RemotePreview() {
  return (
    <FeatureSection
      id="remote"
      title="Pair your phone as a remote."
      description="On your TV or computer, enable Remote Control. Scan the pairing QR code with your phone to control playback without starting a second audio stream."
      note={
        <>
          Can’t scan the code?{' '}
          <Link
            to="/remotes/join"
            prefetch="intent"
            onClick={followSiteLink}
            className="text-theme focus-visible:ring-secondary rounded underline underline-offset-4 hover:no-underline focus-visible:ring-2 focus-visible:outline-none"
          >
            Pair a remote manually
          </Link>{' '}
          with the Remote ID and pairing code shown on the player.
        </>
      }
    >
      <DeferredContent
        fallback={<div aria-hidden="true" className="h-180 sm:h-130" />}
      >
        <LazyRemotePlayerDemo />
      </DeferredContent>
    </FeatureSection>
  );
}
