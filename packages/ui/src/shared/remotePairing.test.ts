import type { RemotePairingV2 } from '@vibes/models';
import { assert, test } from 'vitest';
import { remotePairingUrl } from './remotePairing';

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

test.each(['https://zoff.me', 'https://example.test'])(
  'encodes pairing links at %s',
  (origin) => {
    assert.equal(
      remotePairingUrl(pairing, origin),
      `${origin}/remotes/join?remoteId=remote%201&pair=token%2F%2B`,
    );
  },
);
