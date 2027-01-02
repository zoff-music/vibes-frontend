import type { PlaylistItem, Providers, RoomType, RoomV2 } from '@vibes/models';
import type { ReactNode, RefObject } from 'preact/compat';
import type { RoomCommand } from './commands';

export interface DesktopTransportBarProps {
  compact?: boolean;
  roomType: RoomType;
  currentPlaylistItem: PlaylistItem | null;
  isPlaying: boolean;
  canPlay: boolean;
  canSkip: boolean;
  isSkipping: boolean;
  showReset: boolean;
  isHost: boolean;
  onPlay: () => void;
  onPause: () => void;
  onSkip: () => void;
  onReset: () => void;
  volume: number;
  onVolumeChange: (volume: number) => void;
  onToggleMuted: () => void;
  onPopOut?: () => void;
  /** Right-hand controls before the volume, e.g. inspector toggles. */
  aside?: ReactNode;
}

export interface FloatingPlayerBarProps {
  roomName: string;
  currentPlaylistItem: PlaylistItem | null;
  isPlaying: boolean;
  canPlay: boolean;
  canSkip: boolean;
  isSkipping: boolean;
  onPlay: () => void;
  onPause: () => void;
  onSkip: () => void;
}

export interface DesktopQueueListProps {
  playingId: string | null;
  playlistItems: PlaylistItem[];
  scrollRef?: RefObject<HTMLDivElement | null>;
  itemLabel: 'song' | 'video';
  isAdmin?: boolean;
  votingPlaylistItemId: string | null;
  filtered?: boolean;
  onClearFilter?: () => void;
  onVote?: (id: string) => void;
  onRemove: (id: string) => void;
  onAdd: () => void;
}

export interface DesktopInspectorTogglesProps {
  roomId: string;
}

export interface DesktopLauncherProps {
  room: RoomV2;
  providers: Providers;
  canAdd: boolean;
  canSkip: boolean;
  hasItem: boolean;
  isSkipping: boolean;
  skip: () => ReturnType<RoomCommand['run']>;
}

export interface DesktopPlaybackCommandsOptions {
  roomId: string;
  roomName: string | null;
  currentPlaylistItem: PlaylistItem | null;
  isPlaying: boolean;
  canPlay: boolean;
  canSkip: boolean;
  play: () => void;
  pause: () => void;
  skip: () => void;
  volume: number;
  setVolume: (volume: number) => void;
  toggleMuted: () => void;
}
