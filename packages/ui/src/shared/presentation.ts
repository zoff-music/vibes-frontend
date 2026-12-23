export interface PlaybackPresentation {
  boundedPositionMs: number;
  progress: number;
}

export function getPlaybackPresentation(
  positionMs: number,
  durationMs: number,
): PlaybackPresentation {
  const safeDurationMs = Math.max(durationMs, 0);
  const boundedPositionMs = Math.min(Math.max(positionMs, 0), safeDurationMs);

  return {
    boundedPositionMs,
    progress: safeDurationMs > 0 ? boundedPositionMs / safeDurationMs : 0,
  };
}

export function formatPlaybackMilliseconds(milliseconds: number): string {
  return formatPlaybackSeconds(milliseconds / millisecondsPerSecond);
}

export function formatPlaybackSeconds(seconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(safeSeconds / secondsPerMinute);
  const remainingSeconds = safeSeconds % secondsPerMinute;

  return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
}

export function getQueueRemainderLabel(
  totalCount: number,
  visibleCount: number,
): string | null {
  const remainder = Math.max(totalCount - visibleCount, 0);

  if (remainder === 0) return null;
  if (visibleCount === 0) return `${remainder} queued`;

  return `and ${remainder} more`;
}

export function getProviderDisplayName(provider: string): string {
  if (provider === 'youtube') return 'YouTube';

  if (provider === 'soundcloud') return 'SoundCloud';

  return provider;
}

export function chunkItems<Item>(
  items: readonly Item[],
  chunkSize: number,
): Item[][] {
  if (chunkSize <= 0) return [];

  const chunks: Item[][] = [];

  for (let index = 0; index < items.length; index += chunkSize) {
    chunks.push(items.slice(index, index + chunkSize));
  }

  return chunks;
}

export const playlistPromptExamples = {
  MUSIC: [
    'Late-night synthwave for a rainy drive',
    'Sunday morning coffee jazz',
    '2000s indie anthems',
  ],
  WATCH: [
    'A trip through the solar system',
    'Classic stand-up sets',
    'Lo-fi cooking videos',
  ],
} as const;

export const playlistGenerationMessages = [
  'Generating your playlist',
  'Finding picks that fit your idea',
  'Digging through hidden gems',
  'Looking for the perfect opener',
  'Balancing familiar favorites',
  'Adding a few surprises',
  'Checking every pick',
  'Keeping the energy flowing',
  'Putting the playlist in order',
  'Giving the queue a final polish',
  'Building your shared room',
  'Almost ready to press play',
  'Reading between the lines',
  'Matching the mood to the moment',
  'Following your inspiration',
  'Chasing the right kind of energy',
  'Mixing classics with discoveries',
  'Trimming anything that breaks the flow',
  'Looking for official releases',
  'Double-checking the playlist choices',
  'Shaping the middle of the playlist',
  'Saving the best finish for last',
  'Keeping the playlist coherent',
  'Finding one last hidden gem',
] as const;

export const playlistGenerationMessageIntervalMs = 1_800;

const millisecondsPerSecond = 1_000;

const secondsPerMinute = 60;

// Leave space for the remaining count only when the queue needs it.
// TV and Cast show complete rows, with the QR and controls outside this area.
export function getScreenQueueCount(
  height: number,
  rowHeight: number,
  total: number,
) {
  if (height <= 0 || rowHeight <= 0 || total <= 0) return 0;
  const limit = 5;
  const available = Math.min(limit, Math.floor(height / rowHeight));
  if (total <= available) return total;
  return Math.min(limit, Math.max(0, Math.floor((height - 28) / rowHeight)));
}
