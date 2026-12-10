import assert from 'node:assert/strict';
import type { CastSession } from '@vibes/models';
import { afterEach, test, vi } from 'vitest';
import type { DesktopCast, DesktopCastEvent } from '../src/utils/desktopBridge';

function fakeCast() {
  const sent: Record<string, unknown>[] = [];
  let onEvent: (event: DesktopCastEvent) => void = () => {};
  const cast: DesktopCast = {
    devices: vi.fn(async () => [
      { id: 'tv-1', name: 'Living Room TV', model: 'Chromecast' },
    ]),
    connect: vi.fn(async (deviceId, handler) => {
      onEvent = handler;
      return { sessionId: 's-1', deviceId, deviceName: 'Living Room TV' };
    }),
    send: vi.fn(async (message: string) => {
      sent.push(JSON.parse(message));
    }),
    disconnect: vi.fn(async () => {}),
  };
  vi.stubGlobal('window', { zoffDesktop: { cast } });

  return { cast, sent, emit: (event: DesktopCastEvent) => onEvent(event) };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

const { DesktopCastManager } = await import(
  '../src/services/cast/DesktopCastManager'
);

test('desktop discovery waits for the Cast panel before touching the network', async () => {
  const { cast } = fakeCast();
  const manager = new DesktopCastManager();

  assert.deepEqual(await manager.discoverDevices(), []);
  assert.equal(vi.mocked(cast.devices).mock.calls.length, 0);

  await manager.forceDiscovery();
  const devices = await manager.discoverDevices();
  assert.deepEqual(
    devices.map(({ id, name, type }) => ({ id, name, type })),
    [{ id: 'tv-1', name: 'Living Room TV', type: 'chromecast' }],
  );
  manager.destroy();
});

test('desktop casting hands the room to the custom receiver', async () => {
  const { cast, sent, emit } = fakeCast();
  const manager = new DesktopCastManager();
  const sessions: CastSession[] = [];
  manager.onSessionStateChange((session) => sessions.push({ ...session }));

  await manager.forceDiscovery();
  await manager.discoverDevices();
  const session = await manager.connectToDevice('tv-1');
  assert.equal(session.state, 'connected');
  assert.equal(session.deviceName, 'Living Room TV');

  await manager.joinRoom('electro', 'token-1');
  assert.equal(sent[0]?.action, 'joinRoom');
  assert.equal(sent[0]?.roomId, 'electro');
  assert.equal(sent[0]?.castToken, 'token-1');

  // A receiver that reloads asks again; the sender repeats the handshake.
  emit({ type: 'message', data: JSON.stringify({ action: 'receiverReady' }) });
  await vi.waitFor(() => assert.equal(sent.length, 2));
  assert.equal(sent[1]?.action, 'joinRoom');

  emit({ type: 'closed', reason: 'stopped' });
  assert.equal(manager.isConnected(), false);
  assert.deepEqual(
    sessions.map((entry) => entry.state),
    ['connecting', 'connected', 'disconnected'],
  );

  await manager.updateQueue([]);
  assert.equal(sent.length, 2);
  assert.equal(vi.mocked(cast.connect).mock.calls[0]?.[0], 'tv-1');
  manager.destroy();
});
