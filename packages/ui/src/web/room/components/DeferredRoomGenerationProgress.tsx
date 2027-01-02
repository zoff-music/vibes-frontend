import { lazy, Suspense } from 'preact/compat';
import type { RoomGenerationProgressProps } from '../../components/RoomGenerationProgress';

const LazyRoomGenerationProgress = lazy(async () => {
  const module = await import('../../components/RoomGenerationProgress');

  return {
    default: module.RoomGenerationProgress,
  };
});

export function DeferredRoomGenerationProgress({
  isFailed,
  ...props
}: RoomGenerationProgressProps) {
  return (
    <Suspense
      fallback={
        <div
          className="text-theme-muted mx-auto flex h-full min-h-64 items-center justify-center p-8"
          role="status"
        >
          {isFailed
            ? 'Playlist generation stopped'
            : 'Preparing your playlist…'}
        </div>
      }
    >
      <LazyRoomGenerationProgress isFailed={isFailed} {...props} />
    </Suspense>
  );
}
