import { NotFoundView } from '@vibes/ui/web';
import { LostTrack } from './LostTrack';

export function NotFoundPage() {
  return (
    <NotFoundView
      title={
        <>
          Lost the page.
          <br />
          Found a banger.
        </>
      }
      description="There’s nothing at this address. While you’re here, we dug a classic out of the crates. Press play, trust us."
    >
      <LostTrack />
    </NotFoundView>
  );
}
