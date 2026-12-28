import { PlaybackActivityProvider } from '@vibes/shared';
import type { PropsWithChildren } from 'react';
import { useMobileActivity } from '@/hooks/use-mobile-activity';

export function MobileAnalytics({ children }: PropsWithChildren) {
  const heartbeat = useMobileActivity();

  return (
    <PlaybackActivityProvider value={heartbeat}>
      {children}
    </PlaybackActivityProvider>
  );
}
