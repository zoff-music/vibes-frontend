import type { RemotePairingV2 } from '@vibes/models';
import { publicUrl } from './desktopBridge';

/**
 * The link a phone opens to pair with this player. The desktop app serves Zoff
 * from localhost, so its codes point at zoff.me instead.
 */
export function remotePairingUrl(pairing: RemotePairingV2): string {
  return publicUrl(
    `${window.location.origin}/remotes/join?remoteId=${encodeURIComponent(pairing.id)}&pair=${encodeURIComponent(pairing.pairingToken)}`,
  );
}
