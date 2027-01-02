import type { CastingTokenResponse } from '../schemas/casting';
import type { RoomGenerationUpdate } from '../schemas/generate';
import type { ModerationRequest } from '../schemas/moderation';
import type {
  PlaybackStateV2,
  SkipPlaylistItemResponse,
} from '../schemas/playback';
import type {
  AddPlaylistItemRequest,
  AddPlaylistItemResponse,
  AddPlaylistRequestV2,
} from '../schemas/playlist';
import type { RoomUpdateV2, RoomV2 } from '../schemas/room';
import type {
  ProviderItem,
  ProviderPlaylist,
  ProviderSearchResponse,
} from '../schemas/search';
import type { SessionResponseV2 } from '../schemas/session';
import type { AddPlaylistResponse } from '../schemas/songs';

export type RoomCommandIntent =
  | 'moderate'
  | 'sendMessage'
  | 'addPlaylist'
  | 'addPlaylistItem'
  | 'castingToken'
  | 'generatePlaylist'
  | 'joinRoom'
  | 'playback'
  | 'providerPlaylist'
  | 'providerItem'
  | 'removePlaylistItem'
  | 'reportPlaybackFailure'
  | 'resetPlayback'
  | 'search'
  | 'skip'
  | 'updateRoom'
  | 'votePlaylistItem';

export interface RoomCommandResult {
  addPlaylist?: AddPlaylistResponse;
  addPlaylistItem?: AddPlaylistItemResponse;
  casting?: {
    roomId: string;
    token: CastingTokenResponse;
  };
  error?: string;
  retryAfterMs?: number;
  errorAction?: 'adminLogin' | 'playlistAuth';
  intent: RoomCommandIntent;
  generation?: RoomGenerationUpdate;
  playback?: PlaybackStateV2;
  playlist?: ProviderPlaylist;
  provider?: 'soundcloud' | 'youtube';
  room?: RoomV2;
  searchResults?: ProviderSearchResponse;
  session?: SessionResponseV2;
  skip?: SkipPlaylistItemResponse;
  item?: ProviderItem;
}

export interface RoomCommandInput {
  moderation?: ModerationRequest;
  playlistAuthorization?: string;
  text?: string;
  action?: 'pause' | 'play' | 'seek';
  errorCode?: string;
  force?: boolean;
  intent: RoomCommandIntent;
  password?: string;
  positionMs?: number;
  prompt?: string;
  provider?: 'soundcloud' | 'youtube';
  room?: RoomUpdateV2;
  playlistItem?: AddPlaylistItemRequest;
  playlistItemId?: string;
  sourceId?: string;
  providerUrl?: string;
  playlist?: AddPlaylistRequestV2;
}
