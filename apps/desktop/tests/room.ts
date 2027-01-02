import type { RoomV2 } from '@vibes/models';

export const room: RoomV2 = {
  id: 'movie night',
  name: 'Movie Night',
  roomType: 'WATCH',
  mode: 'host',
  createdAt: '2026-01-01',
  isGenerating: false,
  generationCount: 0,
  roomGenerationMaxDailyCount: 1,
  roomGenerationMaxExistingPlaylistItems: 20,
  hasPassword: false,
  settings: {
    skipAllowed: true,
    democraticSkip: false,
    skipVoteThreshold: 50,
    maxContinuousAdds: 0,
    removeOnPlay: true,
    allowDuplicates: false,
    enabledSources: ['youtube', 'soundcloud'],
    public: true,
    playlistImport: true,
  },
};
