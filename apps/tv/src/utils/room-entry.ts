import { playlistPromptExamples } from '@vibes/ui/shared';
import type { TvRoomTypeFilter } from './recent-rooms';

export function getTvRoomEntry(
  roomType: TvRoomTypeFilter,
  isAIMode: boolean,
  loading: boolean,
  generationMessage: string,
) {
  if (!isAIMode) {
    return {
      placeholder: 'Room name',
      submitLabel: loading ? 'Joining…' : 'Join or create',
    };
  }

  return {
    placeholder:
      playlistPromptExamples[roomType === 'WATCH' ? 'WATCH' : 'MUSIC'][0],
    submitLabel: loading ? generationMessage : 'Generate playlist',
  };
}
