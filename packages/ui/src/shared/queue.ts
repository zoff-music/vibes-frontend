import type { PlaybackRestriction } from '@vibes/models';
import type { SourceType } from '@vibes/shared';
export interface ProviderItem {
  id: string;
  title: string;
  publisher: string;
  thumbnailUrl: string;
  duration?: string;
  providerUrl?: string;
  source: SourceType;
  playbackRestriction?: PlaybackRestriction;
}

export interface PreviewItem extends ProviderItem {
  key: string;
}

export interface PlaylistPreview {
  title?: string;
  items: PreviewItem[];
  truncated: boolean;
  skippedEmbeddingCount: number;
  skippedMadeForKidsCount: number;
  skippedRoomTypeCount: number;
}

export const orderedProviders: SourceType[] = ['youtube', 'soundcloud'];

export const providerNames: Record<SourceType, string> = {
  soundcloud: 'SoundCloud',
  youtube: 'YouTube',
};

export const playbackRestrictionMessages: Record<
  Exclude<PlaybackRestriction, undefined>,
  string
> = {
  age: 'Age-restricted. May not play in Zoff or on Chromecast.',
  embedding: 'YouTube limits embedded playback for this video.',
  region: 'Region-restricted. Availability depends on location.',
};

export const playbackRestrictionLabels: Record<
  Exclude<PlaybackRestriction, 'age' | 'region' | undefined>,
  string
> = {
  embedding: 'Embed',
};
