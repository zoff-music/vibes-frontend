import type * as v from 'valibot';
import {
  castDeviceSchema,
  castDeviceTypeSchema,
  castErrorSchema,
  castSessionSchema,
  castSessionStateSchema,
  mediaInfoSchema,
} from '../schemas/casting';
import type { PlaybackStateV2 } from '../schemas/playback';
import type { PlaylistItem } from '../schemas/playlist';

// Inferred Types
export type CastDeviceType = v.InferOutput<typeof castDeviceTypeSchema>;

export type CastSessionState = v.InferOutput<typeof castSessionStateSchema>;

export type CastDevice = v.InferOutput<typeof castDeviceSchema>;

export type CastSession = v.InferOutput<typeof castSessionSchema>;

export type MediaInfo = v.InferOutput<typeof mediaInfoSchema>;

export type CastError = Omit<
  v.InferOutput<typeof castErrorSchema>,
  'details'
> & {
  details?: unknown;
};

/** Display metadata sent to the receiver. */
export interface CastRoomInfo {
  name: string;
  participantCount: number;
}

/** Room credentials passed to a Cast receiver. */
export interface CastRoomConnection {
  castToken?: string;
  casterId?: string;
  roomId: string;
}

// Interfaces (Non-schema types)
export interface CastManager {
  // Device Discovery
  discoverDevices(): Promise<CastDevice[]>;
  getAvailableDevices(): CastDevice[];
  forceDiscovery(): Promise<void>;
  stopDiscovery?(): void;
  prepareLocalReceiverWindow(): boolean;
  getDebugInfo(): unknown;
  destroy(): void;
  updateTheme(theme: 'dark' | 'light'): Promise<void>;
  onDevicesChanged?(callback: (devices: CastDevice[]) => void): void;

  // Connection Management
  connectToDevice(deviceId: string): Promise<CastSession>;
  disconnectFromDevice(deviceId: string): Promise<void>;

  // Playback Control
  castMedia(mediaInfo: MediaInfo, playlistItem: PlaylistItem): Promise<void>;
  updateQueue(queue: PlaylistItem[]): Promise<void>;
  updateRoomInfo(roomInfo: CastRoomInfo): Promise<void>;
  syncPlaybackState(state: PlaybackStateV2): Promise<void>;
  joinRoom(roomId: string, castToken: string): Promise<void>;

  // Event Handling
  onDeviceAvailable(callback: (device: CastDevice) => void): void;
  onSessionStateChange(callback: (session: CastSession) => void): void;
  onCastError(callback: (error: CastError) => void): void;
}
