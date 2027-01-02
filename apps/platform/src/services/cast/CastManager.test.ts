import assert from 'node:assert/strict';
import { CAST_DEVICE_PICKER_ID } from '@vibes/shared/cast';
import { afterEach, test, vi } from 'vitest';

vi.mock('@vibes/shared/themeStore', () => ({
  useThemeStore: { getState: () => ({ resolvedTheme: 'dark' }) },
}));

vi.mock('./constants', () => ({
  CAST_APPLICATION_ID: 'app',
  CUSTOM_RECEIVER_URL: '',
  DEVELOPMENT_MODE: false,
  LOCAL_EMULATOR_ENABLED: false,
  LOCAL_EMULATOR_DEVICE_ID: 'local',
}));

test('Cast framework owns discovery, resume, disconnect and listener cleanup', async () => {
  const listeners = new Map<
    string,
    (event: { sessionState: string }) => void
  >();
  const messages = new Set<unknown>();
  let session: typeof cafSession | null = null;
  let requests = 0;
  let muted = true;
  let options: { resumeSavedSession?: boolean; autoJoinPolicy?: string } = {};
  const rawSession = {
    sessionId: 'session',
    receiver: { label: 'device', friendlyName: 'Living room' },
    addMessageListener: (_namespace: string, listener: unknown) =>
      messages.add(listener),
    removeMessageListener: (_namespace: string, listener: unknown) =>
      messages.delete(listener),
  };
  const cafSession = {
    getSessionObj: () => rawSession,
    setMute: async (value: boolean) => {
      muted = value;
    },
  };
  const context = {
    addEventListener: (
      type: string,
      listener: (event: { sessionState: string }) => void,
    ) => listeners.set(type, listener),
    removeEventListener: (
      type: string,
      listener: (event: { sessionState: string }) => void,
    ) => {
      assert.equal(listeners.get(type), listener);
      listeners.delete(type);
    },
    setOptions: (value: typeof options) => {
      options = value;
    },
    getCastState: () => 'available',
    getCurrentSession: () => session,
    requestSession: async () => {
      requests++;
      session = cafSession;
      listeners.get('session')!({ sessionState: 'started' });
    },
    endCurrentSession: (stop: boolean) => {
      assert.equal(stop, true);
      session = null;
      listeners.get('session')?.({ sessionState: 'ended' });
    },
  };
  const chromeMock = {
    cast: { AutoJoinPolicy: { TAB_AND_ORIGIN_SCOPED: 'origin' } },
  };
  vi.stubGlobal('chrome', chromeMock);
  vi.stubGlobal('window', { chrome: chromeMock });
  vi.stubGlobal('cast', {
    framework: {
      CastContext: { getInstance: () => context },
      CastContextEventType: {
        CAST_STATE_CHANGED: 'cast',
        SESSION_STATE_CHANGED: 'session',
      },
      CastState: { NO_DEVICES_AVAILABLE: 'unavailable' },
      SessionState: {
        SESSION_STARTED: 'started',
        SESSION_RESUMED: 'resumed',
        SESSION_ENDED: 'ended',
      },
    },
  });

  const { castManager } = await import('./CastManager');
  const states: string[] = [];
  castManager.onSessionStateChange((value: { state: string }) =>
    states.push(value.state),
  );

  assert.equal(
    (await castManager.discoverDevices())[0].id,
    CAST_DEVICE_PICKER_ID,
  );
  assert.equal(options.resumeSavedSession, true);
  assert.equal(
    (await castManager.connectToDevice(CAST_DEVICE_PICKER_ID)).deviceId,
    'device',
  );
  assert.equal(requests, 1);
  assert.equal(muted, false);
  assert.equal(messages.size, 1);
  listeners.get('session')!({ sessionState: 'resumed' });
  assert.equal(messages.size, 1);
  await castManager.disconnectFromDevice('device');
  assert.equal(messages.size, 0);
  assert.deepEqual(states, ['connected', 'disconnected']);
  castManager.destroy();
  assert.equal(listeners.size, 0);
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});
