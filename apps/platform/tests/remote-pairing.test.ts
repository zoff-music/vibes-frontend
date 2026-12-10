import assert from 'node:assert/strict';
import type { RemotePairingV2 } from '@vibes/models';
import { afterEach, test, vi } from 'vitest';
import { remotePairingUrl } from '../src/utils/remotePairing';

const pairing: RemotePairingV2 = {
  id: 'remote 1',
  currentRoomId: '',
  currentPlaylistItemId: '',
  playbackPositionMs: 0,
  playbackIsPlaying: false,
  playbackObservedAt: '',
  partyMode: false,
  pairingExpiresAt: '2026-12-10T20:00:00Z',
  lastSeenAt: '2026-12-10T19:50:00Z',
  pairingToken: 'token/+',
  pairingCode: 'ABC123',
};

afterEach(() => {
  vi.unstubAllGlobals();
});

test('desktop pairing codes point phones at zoff.me, not localhost', () => {
  vi.stubGlobal('window', {
    location: { origin: 'http://localhost:3018' },
    zoffDesktop: {},
  });

  assert.equal(
    remotePairingUrl(pairing),
    'https://zoff.me/remotes/join?remoteId=remote%201&pair=token%2F%2B',
  );
});

test('web pairing codes keep the site origin', () => {
  vi.stubGlobal('window', { location: { origin: 'https://zoff.me' } });

  assert.equal(
    remotePairingUrl(pairing),
    'https://zoff.me/remotes/join?remoteId=remote%201&pair=token%2F%2B',
  );
});
