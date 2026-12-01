import type { RoomType } from '@vibes/models';
import { getRoomLabels } from '@vibes/ui/shared';
import { SparklesIcon } from '@vibes/ui/web';

interface RoomGenerationStatusProps {
  roomType: RoomType;
}

export function RoomGenerationStatus({ roomType }: RoomGenerationStatusProps) {
  const labels = getRoomLabels(roomType);

  return (
    <div
      role="status"
      aria-live="polite"
      className="border-secondary/30 bg-secondary/10 mb-3 flex shrink-0 items-center gap-3 rounded-2xl border px-3 py-2.5"
    >
      <span
        aria-hidden="true"
        className="bg-secondary/15 dark:text-secondary flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-cyan-700"
      >
        <SparklesIcon className="h-4 w-4 motion-safe:animate-pulse" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="text-theme block text-sm font-medium">
          Generating {labels.items}…
        </span>
        <span className="text-theme-muted block text-xs">
          New {labels.items} will appear in Up next as they are found.
        </span>
      </span>
    </div>
  );
}
