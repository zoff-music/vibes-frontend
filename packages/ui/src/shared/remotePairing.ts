import type { RemotePairingV2 } from '@vibes/models';

export function remotePairingUrl(pairing: RemotePairingV2, origin: string) {
  return `${origin}/remotes/join?remoteId=${encodeURIComponent(pairing.id)}&pair=${encodeURIComponent(pairing.pairingToken)}`;
}
