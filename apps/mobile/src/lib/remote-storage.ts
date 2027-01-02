import { deleteSecureValue, setSecureValue } from './secure-storage';
import type { StoredRemoteSession } from './startup-preferences';
import { remoteStorageKey, remoteTokenStorageKey } from './storage-keys';

export async function storeRemoteSession(session: StoredRemoteSession | null) {
  if (session && (!session.id?.trim() || !session.controllerToken?.trim()))
    return 'The remote session was invalid.';

  const [id, token] = session
    ? await Promise.all([
        setSecureValue(remoteStorageKey, session.id),
        setSecureValue(remoteTokenStorageKey, session.controllerToken),
      ])
    : await Promise.all([
        deleteSecureValue(remoteStorageKey),
        deleteSecureValue(remoteTokenStorageKey),
      ]);
  if (!id[0] && !token[0]) return '';
  return session
    ? 'Could not save the remote session.'
    : 'Could not remove the saved remote session.';
}
