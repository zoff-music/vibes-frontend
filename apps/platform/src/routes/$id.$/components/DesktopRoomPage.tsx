import { useRouteLoaderData } from '@kasperrt/smolter/preact';
import type { RoomV2 } from '@vibes/models';
import { lazy, Suspense, useEffect, useRef } from 'preact/compat';
import type { RootLoaderData } from '../../../root/loader';

const LazySharePage = lazy(async () => {
  const module = await import('./DesktopSharePage');
  return { default: module.DesktopSharePage };
});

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

/** Floating Share modal over the live room; backdrop click or Esc closes it. */
export function DesktopRoomPage({
  roomId,
  displayRoom,
  shareUrl,
  onOpenPartyScreen,
  onClose,
}: DesktopRoomPageProps) {
  const root = useRouteLoaderData<RootLoaderData>('root');
  const backdropPressRef = useRef(false);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest('input, textarea, select, [contenteditable="true"]'))
        return;
      event.preventDefault();
      onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pt-12 sm:p-6 sm:pt-12">
      <button
        type="button"
        tabIndex={-1}
        aria-label="Close Share"
        className="fixed inset-0 cursor-default bg-black/50 backdrop-blur-xs"
        onPointerDown={() => {
          backdropPressRef.current = true;
        }}
        onClick={() => {
          if (backdropPressRef.current) onClose();
          backdropPressRef.current = false;
        }}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Share ${displayRoom.name}`}
        onPointerUp={() => {
          backdropPressRef.current = false;
        }}
        className="border-theme bg-theme text-theme relative flex max-h-[min(46rem,calc(100dvh-5rem))] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border shadow-2xl"
      >
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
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
        </div>
      </div>
    </div>
  );
}
