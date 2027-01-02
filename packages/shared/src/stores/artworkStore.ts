import { create } from 'zustand';
import { browserStorage } from '../utils/browserStorage';

interface ArtworkPreference {
  enabled: boolean;
  setEnabled: (enabled: boolean) => void;
}

// Keep the original storage key for existing preferences on both clients.
const storageKey = 'zoff-desktop-artwork-mode';

function readPreference() {
  const mode = browserStorage.getItem(storageKey);
  return (
    mode === 'matching' || mode === 'analogous' || mode === 'complementary'
  );
}

export const useArtworkStore = create<ArtworkPreference>((set) => ({
  enabled: readPreference(),
  setEnabled: (enabled) => {
    set({ enabled });
    browserStorage.setItem(storageKey, enabled ? 'matching' : 'off');
  },
}));
