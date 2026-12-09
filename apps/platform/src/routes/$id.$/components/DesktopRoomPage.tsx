import { useRouteLoaderData } from '@kasperrt/smolter/preact';
import type { RoomV2 } from '@vibes/models';
import { lazy, Suspense, useEffect } from 'preact/compat';
import type { RootLoaderData } from '../../../root/loader';

const LazySharePage = lazy(async () => {
  const module = await import('./DesktopSharePage');
  return { default: module.DesktopSharePage };
});

export type DesktopRoomPageName = 'share';

interface DesktopRoomPageProps {
  roomId: string;
  displayRoom: RoomV2;
  shareUrl: string;
  onOpenPartyScreen: () => void;
  onClose: () => void;
}

function PageLoading() {
  return (
    <div
      role="status"
      className="text-theme-muted flex min-h-40 items-center justify-center gap-2 text-xs"
    >
      <span className="border-theme border-t-primary size-4 animate-spin rounded-full border-2" />
      Loading…
    </div>
  );
}

/** Hosts the Share stage page inside a room; Esc returns to the player. */
export function DesktopRoomPage({
  roomId,
  displayRoom,
  shareUrl,
  onOpenPartyScreen,
  onClose,
}: DesktopRoomPageProps) {
  const root = useRouteLoaderData<RootLoaderData>('root');

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest('input, textarea, select, [contenteditable="true"]'))
        return;
      onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <section
      aria-label="Share room"
      className="desktop-stage-page col-start-1 row-start-1 min-h-0 min-w-0 overflow-y-auto overscroll-contain"
    >
      <Suspense fallback={<PageLoading />}>
        <LazySharePage
          roomId={roomId}
          roomName={displayRoom.name}
          roomType={displayRoom.roomType}
          url={shareUrl}
          embedBasePath={root?.embedBasePath ?? '/embed'}
          onOpenPartyScreen={onOpenPartyScreen}
          onClose={onClose}
        />
      </Suspense>
    </section>
  );
}
