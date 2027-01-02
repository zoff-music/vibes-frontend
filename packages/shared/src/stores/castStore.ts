import type { CastManager } from '@vibes/models';
import {
  type CastDevice,
  type CastError,
  type CastRoomInfo,
  type CastSession,
  type PlaybackStateV2,
  type PlaylistItem,
} from '@vibes/models';
import { create } from 'zustand';
import type { ResolvedColorScheme } from '../types';
import { browserDebugLog } from '../utils/debug';
import { afterFirstPaint } from '../utils/paint';
import { safeWrap, safeWrapAsync } from '../wrap';

export const CAST_DEVICE_PICKER_ID = 'chromecast-available';

let loadManager: (() => Promise<CastManager>) | undefined;
let manager: Promise<CastManager> | undefined;
let loadedCastManager: CastManager | null = null;
let isCastInitializationStarted = false;

export function configureCast(
  isSupported: boolean,
  load: () => Promise<CastManager>,
) {
  loadManager = load;
  useCastStore.setState({ isSupported });
}

export async function getCastManager() {
  if (!loadManager) throw new Error('Cast manager is not configured');
  manager ??= loadManager();
  loadedCastManager = await manager;
  return loadedCastManager;
}

const isHttpUrl = (value: string) =>
  value.startsWith('http://') || value.startsWith('https://');

const buildSoundCloudContentId = (sourceId: string) => {
  if (!sourceId) {
    return '';
  }

  if (isHttpUrl(sourceId)) {
    return sourceId;
  }

  return `https://api.soundcloud.com/tracks/${sourceId}`;
};

interface CastState {
  // State
  isSupported: boolean;
  isInitialized: boolean;
  availableDevices: CastDevice[];
  currentSession: CastSession | null;
  isConnected: boolean;
  lastError: CastError | null;
  isDiscovering: boolean;

  // Actions
  initialize: () => Promise<void>;
  discoverDevices: () => Promise<void>;
  connectToDevice: (deviceId: string) => Promise<void>;
  disconnectFromDevice: (deviceId: string) => Promise<void>;
  castCurrentPlaylistItem: (playlistItem: PlaylistItem) => Promise<void>;
  syncPlaybackState: (state: PlaybackStateV2) => Promise<void>;
  updateQueue: (queue: PlaylistItem[]) => Promise<void>;
  updateRoomInfo: (roomInfo: CastRoomInfo) => Promise<void>;
  joinRoom: (roomId: string, castToken: string) => Promise<void>;
  updateTheme: (theme: ResolvedColorScheme) => Promise<void>;
  clearError: () => void;
  cleanup: () => void;
}

export const useCastStore = create<CastState>((set, get) => ({
  // Initial state
  isSupported: false,
  isInitialized: false,
  availableDevices: [],
  currentSession: null,
  isConnected: false,
  lastError: null,
  isDiscovering: false,

  // Actions
  initialize: async () => {
    if (!get().isSupported) return;

    if (get().isInitialized || isCastInitializationStarted) return;

    isCastInitializationStarted = true;
    browserDebugLog('[Cast] store initialize:start');
    set({ lastError: null });

    // The Cast SDK runs on the main thread; let the page paint first.
    await afterFirstPaint();
    const castManager = await getCastManager();

    // Set up event listeners
    if (castManager.onDevicesChanged) {
      castManager.onDevicesChanged((availableDevices) =>
        set({ availableDevices }),
      );
    } else {
      castManager.onDeviceAvailable((device) => {
        browserDebugLog('[Cast] store device available', device);
        set((state) => {
          // Remove existing device with same ID and add updated one
          const filteredDevices = state.availableDevices.filter(
            (d) => d.id !== device.id,
          );

          return {
            availableDevices: [...filteredDevices, device],
          };
        });
      });
    }

    castManager.onSessionStateChange((session) => {
      browserDebugLog('[Cast] store session state change', session);
      set({
        currentSession: session,
        isConnected: session.state === 'connected',
      });
    });

    castManager.onCastError((error) => {
      console.error('[Cast] store received error', error);
      set({ lastError: error });
    });

    // Discover initial devices
    const [error, devices] = await safeWrapAsync(castManager.discoverDevices());

    if (error) {
      isCastInitializationStarted = false;
      console.error('Failed to initialize casting:', error);
      set({
        isSupported: false,
        lastError: {
          code: 'INITIALIZATION_FAILED',
          description: 'Failed to initialize casting system',
          details: error,
        },
      });

      return;
    }

    browserDebugLog('[Cast] store initialize:devices', devices);
    set({
      isSupported: true,
      isInitialized: true,
      availableDevices: devices || [],
    });
    isCastInitializationStarted = false;
  },

  discoverDevices: async () => {
    browserDebugLog('[Cast] store discoverDevices:start');
    set({ isDiscovering: true, lastError: null });
    const castManager = await getCastManager();
    const [error, devices] = await safeWrapAsync(castManager.discoverDevices());

    if (error) {
      console.error('Failed to discover devices:', error);
      set({
        isDiscovering: false,
        lastError: {
          code: 'DISCOVERY_FAILED',
          description: 'Failed to discover casting devices',
          details: error,
        },
      });

      return;
    }

    browserDebugLog('[Cast] store discoverDevices:done', devices);
    set({
      availableDevices: devices || [],
      isDiscovering: false,
    });
  },

  connectToDevice: async (deviceId: string) => {
    browserDebugLog('[Cast] store connectToDevice:start', { deviceId });
    set({ lastError: null });
    const castManager = await getCastManager();
    const [error, session] = await safeWrapAsync(
      castManager.connectToDevice(deviceId),
    );

    if (error || !session) {
      console.error('Failed to connect to device:', error);
      set({
        lastError: {
          code: 'CONNECTION_FAILED',
          description: 'Failed to connect to casting device',
          details: error,
        },
      });

      return;
    }

    browserDebugLog('[Cast] store connectToDevice:done', session);
    set({
      currentSession: session,
      isConnected: session.state === 'connected',
    });
  },

  disconnectFromDevice: async (deviceId: string) => {
    browserDebugLog('[Cast] store disconnectFromDevice:start', { deviceId });
    set({ lastError: null });
    const castManager = await getCastManager();
    const [error, _] = await safeWrapAsync(
      castManager.disconnectFromDevice(deviceId),
    );

    if (error) {
      console.error('Failed to disconnect from device:', error);
      set({
        lastError: {
          code: 'DISCONNECTION_FAILED',
          description: 'Failed to disconnect from casting device',
          details: error,
        },
      });

      return;
    }

    browserDebugLog('[Cast] store disconnectFromDevice:done', { deviceId });
    set({
      currentSession: null,
      isConnected: false,
    });
  },

  castCurrentPlaylistItem: async (playlistItem: PlaylistItem) => {
    if (!get().isConnected) {
      throw new Error('No active casting session');
    }

    browserDebugLog('[Cast] store castCurrentSong:start', {
      sourceType: playlistItem?.sourceType,
      title: playlistItem?.title,
      sourceId: playlistItem?.sourceId,
    });
    set({ lastError: null });
    const castManager = await getCastManager();

    // Build content URL based on source type
    let contentId = '';

    switch (playlistItem.sourceType) {
      case 'youtube':
        contentId = `https://www.youtube.com/watch?v=${playlistItem.sourceId}`;
        break;
      case 'soundcloud':
        contentId = buildSoundCloudContentId(playlistItem.sourceId);
        break;
      default:
        contentId = playlistItem.sourceId || '';
    }

    const mediaInfo = {
      contentId,
      contentType:
        playlistItem.sourceType === 'youtube' ? 'video/mp4' : 'audio/mp3',
      streamType: 'BUFFERED' as const,
      metadata: {
        title: playlistItem.title || 'Unknown Title',
        artist: playlistItem.publisher || 'Unknown Artist',
        images: playlistItem.thumbnailUrl
          ? [
              {
                url: playlistItem.thumbnailUrl,
                height: 480,
                width: 640,
              },
            ]
          : [],
      },
      duration: playlistItem.duration,
    };

    const [error, _] = await safeWrapAsync(
      castManager.castMedia(mediaInfo, playlistItem),
    );

    if (error) {
      console.error('Failed to cast song:', error);
      set({
        lastError: {
          code: 'CAST_MEDIA_FAILED',
          description: 'Failed to cast media to device',
          details: error,
        },
      });
      throw error;
    }

    browserDebugLog('[Cast] store castCurrentSong:done');
  },

  syncPlaybackState: async (state: PlaybackStateV2) => {
    if (!get().isConnected) return;

    browserDebugLog('[Cast] store syncPlaybackState:start', {
      isPlaying: state?.isPlaying,
      positionMs: state?.positionMs,
      title: state?.currentPlaylistItem?.title,
    });
    set({ lastError: null });
    const castManager = await getCastManager();
    const [error, _] = await safeWrapAsync(
      castManager.syncPlaybackState(state),
    );

    if (error) {
      console.error('Failed to sync playback state:', error);
      set({
        lastError: {
          code: 'SYNC_FAILED',
          description: 'Failed to synchronize playback state',
          details: error,
        },
      });
    }
  },

  updateQueue: async (queue: PlaylistItem[]) => {
    if (!get().isConnected) return;

    browserDebugLog('[Cast] store updateQueue:start', { count: queue.length });
    set({ lastError: null });
    const castManager = await getCastManager();
    const [error, _] = await safeWrapAsync(castManager.updateQueue(queue));

    if (error) {
      console.error('Failed to update queue:', error);
      set({
        lastError: {
          code: 'QUEUE_UPDATE_FAILED',
          description: 'Failed to update queue on cast device',
          details: error,
        },
      });
    }
  },

  updateRoomInfo: async (roomInfo: CastRoomInfo) => {
    if (!get().isConnected) return;

    browserDebugLog('[Cast] store updateRoomInfo:start', roomInfo);
    set({ lastError: null });
    const castManager = await getCastManager();
    const [error, _] = await safeWrapAsync(
      castManager.updateRoomInfo(roomInfo),
    );

    if (error) {
      console.error('Failed to update room info:', error);
      set({
        lastError: {
          code: 'ROOM_UPDATE_FAILED',
          description: 'Failed to update room info on cast device',
          details: error,
        },
      });
    }
  },

  joinRoom: async (roomId: string, castToken: string) => {
    if (!get().isConnected) return;

    browserDebugLog('[Cast] store joinRoom:start', { roomId });
    set({ lastError: null });
    const castManager = await getCastManager();
    const [error, _] = await safeWrapAsync(
      castManager.joinRoom(roomId, castToken),
    );

    if (error) {
      console.error('Failed to join room on cast device:', error);
      set({
        lastError: {
          code: 'JOIN_ROOM_FAILED',
          description: 'Failed to send join room message',
          details: error,
        },
      });
    }
  },

  updateTheme: async (theme: ResolvedColorScheme) => {
    if (!get().isConnected) return;

    const castManager = await getCastManager();
    const [error] = await safeWrapAsync(castManager.updateTheme(theme));

    if (!error) return;

    console.error('Failed to update theme on cast device:', error);
    set({
      lastError: {
        code: 'THEME_UPDATE_FAILED',
        description: 'Failed to update cast display theme',
        details: error,
      },
    });
  },

  clearError: () => {
    set({ lastError: null });
  },

  cleanup: () => {
    browserDebugLog('[Cast] store cleanup:start');
    const [error, _] = safeWrap(() => loadedCastManager?.destroy());

    if (error) {
      console.error('Error during cleanup:', error);
    }

    loadedCastManager = null;
    manager = undefined;
    isCastInitializationStarted = false;

    set({
      isInitialized: false,
      availableDevices: [],
      currentSession: null,
      isConnected: false,
      lastError: null,
      isDiscovering: false,
    });
  },
}));
