import type {
  CastDevice,
  CastError,
  CastRoomInfo,
  CastSession,
  CastSessionState,
  CastManager as ICastManager,
  MediaInfo,
  PlaybackStateV2,
  PlaylistItem,
} from '@vibes/models';
import {
  browserDebugLog,
  type ResolvedColorScheme,
  safeWrap,
  safeWrapAsync,
} from '@vibes/shared';
import { useThemeStore } from '@vibes/shared/themeStore';
import {
  type DesktopCast,
  type DesktopCastDevice,
  type DesktopCastEvent,
  desktopBridge,
} from '../../utils/desktopBridge';
import { CastEventBus } from './EventBus';

const DISCOVERY_WAIT_MS = 3000;
const DISCOVERY_POLL_MS = 300;
const DEVICE_REFRESH_MS = 3000;

const wait = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

const toCastDevice = (device: DesktopCastDevice): CastDevice => ({
  id: device.id,
  name: device.name,
  type: 'chromecast',
  capabilities: ['video_out', 'audio_out'],
  isAvailable: true,
  lastSeen: new Date(),
});

/**
 * Google Cast for the desktop app. WebKit has no Cast SDK, so the native
 * shell finds devices and launches Zoff's custom receiver, then this manager
 * sends the same `urn:x-cast:com.vibez.cast` messages as the Chrome sender.
 *
 * Discovery starts only when the Cast panel opens, so entering a room never
 * triggers the macOS Local Network prompt.
 */
export class DesktopCastManager implements ICastManager {
  private devices: CastDevice[] = [];
  private currentSession: CastSession | null = null;
  private roomCredentials: { castToken: string; roomId: string } | null = null;
  private browsing = false;
  private refreshTimer: ReturnType<typeof setInterval> | null = null;
  private eventBus = new CastEventBus();

  private get native(): DesktopCast {
    const cast = desktopBridge()?.cast;
    if (!cast) throw new Error('Casting is not available in this version');

    return cast;
  }

  // ============================================================
  // Device Discovery
  // ============================================================

  async discoverDevices(): Promise<CastDevice[]> {
    if (!this.browsing) return [];

    const deadline = Date.now() + DISCOVERY_WAIT_MS;
    let devices = await this.native.devices();
    while (devices.length === 0 && Date.now() < deadline) {
      await wait(DISCOVERY_POLL_MS);
      devices = await this.native.devices();
    }
    this.devices = devices.map(toCastDevice);

    return [...this.devices];
  }

  getAvailableDevices(): CastDevice[] {
    return [...this.devices];
  }

  /** Starts Bonjour discovery and keeps the device list fresh. */
  async forceDiscovery(): Promise<void> {
    this.browsing = true;
    if (this.refreshTimer) return;

    this.refreshTimer = setInterval(() => {
      void this.refreshDevices();
    }, DEVICE_REFRESH_MS);
  }

  private async refreshDevices() {
    const [error, devices] = await safeWrapAsync(this.native.devices());
    if (error || !devices) return;

    const known = new Set(this.devices.map((device) => device.id));
    this.devices = devices.map(toCastDevice);
    for (const device of this.devices) {
      if (!known.has(device.id)) this.eventBus.notifyDeviceAvailable(device);
    }
  }

  prepareLocalReceiverWindow(): boolean {
    return false;
  }

  // ============================================================
  // Session Management
  // ============================================================

  async connectToDevice(deviceId: string): Promise<CastSession> {
    if (this.currentSession?.deviceId === deviceId) return this.currentSession;

    const device = this.devices.find((entry) => entry.id === deviceId);
    const connecting: CastSession = {
      id: '',
      deviceId,
      deviceName: device?.name ?? 'Cast device',
      deviceType: 'chromecast',
      state: 'connecting',
      startedAt: new Date(),
    };
    this.eventBus.notifySessionStateChange(connecting);

    const [error, native] = await safeWrapAsync(
      this.native.connect(deviceId, this.handleEvent),
    );

    if (error || !native) {
      const failure = error ?? new Error('Could not start casting');
      this.notifyError({
        code: 'SESSION_FAILED',
        description: failure.message || 'Could not start casting',
        details: failure,
      });
      this.eventBus.notifySessionStateChange({
        ...connecting,
        state: 'disconnected',
      });
      throw failure;
    }

    this.currentSession = {
      id: native.sessionId,
      deviceId: native.deviceId,
      deviceName: native.deviceName,
      deviceType: 'chromecast',
      state: 'connected',
      startedAt: new Date(),
      lastSyncAt: new Date(),
    };
    this.eventBus.notifySessionStateChange(this.currentSession);

    return this.currentSession;
  }

  async disconnectFromDevice(deviceId: string): Promise<void> {
    if (this.currentSession?.deviceId !== deviceId) return;

    await safeWrapAsync(this.native.disconnect());
    this.endSession();
  }

  private handleEvent = (event: DesktopCastEvent) => {
    if (event.type === 'closed') {
      browserDebugLog('[Cast] desktop session closed', event.reason);
      if (event.reason !== 'stopped' && this.currentSession) {
        this.notifyError({
          code: 'SESSION_ENDED',
          description: event.reason,
        });
      }
      this.endSession();

      return;
    }

    const [error, message] = safeWrap(
      () => JSON.parse(event.data) as { action?: string },
    );
    if (error || message?.action !== 'receiverReady') return;

    const credentials = this.roomCredentials;
    if (credentials)
      void this.joinRoom(credentials.roomId, credentials.castToken);
  };

  private endSession() {
    if (!this.currentSession) return;

    const ended: CastSession = {
      ...this.currentSession,
      state: 'disconnected',
      lastSyncAt: new Date(),
    };
    this.currentSession = null;
    this.eventBus.notifySessionStateChange(ended);
  }

  // ============================================================
  // Receiver Messages
  // ============================================================

  private async send(message: Record<string, unknown>) {
    if (this.currentSession?.state !== 'connected') return;

    const [error] = await safeWrapAsync(
      this.native.send(JSON.stringify(message)),
    );
    if (error) console.error('[Cast] failed to message receiver:', error);
  }

  async castMedia(
    _mediaInfo: MediaInfo,
    playlistItem: PlaylistItem,
  ): Promise<void> {
    await this.send({
      action: 'updatePlayback',
      currentSong: playlistItem,
      isPlaying: true,
      positionMs: 0,
      queue: [],
      roomInfo: { name: 'Cast Session', participantCount: 1 },
    });
  }

  async updateQueue(queue: PlaylistItem[]): Promise<void> {
    await this.send({ action: 'updateQueue', queue, timestamp: Date.now() });
  }

  async updateRoomInfo(roomInfo: CastRoomInfo): Promise<void> {
    await this.send({
      action: 'updateRoomInfo',
      roomInfo,
      timestamp: Date.now(),
    });
  }

  async syncPlaybackState(state: PlaybackStateV2): Promise<void> {
    await this.send({
      action: 'syncPlayback',
      isPlaying: state.isPlaying,
      positionMs: state.positionMs,
      currentSong: state.currentPlaylistItem,
      updatedAt: state.updatedAt,
      serverTimeMs: state.serverTimeMs,
      timestamp: Date.now(),
    });
  }

  async joinRoom(roomId: string, castToken: string): Promise<void> {
    this.roomCredentials = { castToken, roomId };
    await this.send({
      action: 'joinRoom',
      roomId,
      castToken,
      theme: useThemeStore.getState().resolvedTheme,
      timestamp: Date.now(),
    });
  }

  async updateTheme(theme: ResolvedColorScheme): Promise<void> {
    await this.send({ action: 'updateTheme', theme, timestamp: Date.now() });
  }

  // ============================================================
  // Events and State
  // ============================================================

  onDeviceAvailable(callback: (device: CastDevice) => void): void {
    this.eventBus.onDeviceAvailable(callback);
  }

  onSessionStateChange(callback: (session: CastSession) => void): void {
    this.eventBus.onSessionStateChange(callback);
  }

  onCastError(callback: (error: CastError) => void): void {
    this.eventBus.onCastError(callback);
  }

  private notifyError(error: CastError) {
    this.eventBus.notifyError(error);
  }

  getCurrentSession(): CastSession | null {
    return this.currentSession;
  }

  isConnected(): boolean {
    return this.currentSession?.state === 'connected';
  }

  getConnectionState(): CastSessionState | null {
    return this.currentSession?.state ?? null;
  }

  getDebugInfo() {
    return {
      sdkLoaded: true,
      sdkAvailable: Boolean(desktopBridge()?.cast),
      apiVersion: undefined,
      receiverAvailability: undefined,
      devices: this.devices,
      currentSession: this.currentSession,
      isInitialized: true,
    };
  }

  destroy(): void {
    if (this.refreshTimer) clearInterval(this.refreshTimer);
    this.refreshTimer = null;
    this.browsing = false;
    if (this.currentSession) void safeWrapAsync(this.native.disconnect());
    this.currentSession = null;
    this.roomCredentials = null;
    this.devices = [];
    this.eventBus.removeAllListeners();
  }
}
