import { DeferredContent } from '@vibes/ui/web';
import { lazy } from 'preact/compat';
import { FeatureSection } from './FeatureSection';

const LazyPartyScreenDemo = lazy(() =>
  import('../seo/PartyScreenDemo').then((module) => ({
    default: module.PartyScreenDemo,
  })),
);

interface PartyScreenGuideProps {
  watch?: boolean;
}

export function PartyScreenGuide({ watch = false }: PartyScreenGuideProps) {
  return (
    <FeatureSection
      id={watch ? 'party-screen' : 'party-requests'}
      title={
        watch
          ? 'Join a watch party by QR code.'
          : 'Take song requests with a QR code.'
      }
      description={
        watch
          ? 'Scan the code in Cinema mode to open the room on your phone. Vote for your favourite or add a video without covering the TV picture.'
          : 'Connect one computer to the speakers, open your music room and choose Share Room, then Party mode. Guests scan the room code, open Add song and vote from their phones. Keep the phones muted to avoid an echo.'
      }
      note={
        watch
          ? 'The room code lets guests join the queue. Pair a remote separately if you want to control the TV player.'
          : 'Use the room QR code for requests. The remote pairing code gives someone control of the player. Keep it for the host.'
      }
      link={{
        to: watch ? '/discovery/apps#tv-and-cast' : '/discovery/apps#remote',
        label: watch ? 'TVs, Chromecast and remotes' : 'Pair the host’s phone',
      }}
    >
      <DeferredContent fallback={<div aria-hidden="true" className="h-130" />}>
        <LazyPartyScreenDemo watch={watch} />
      </DeferredContent>
    </FeatureSection>
  );
}
