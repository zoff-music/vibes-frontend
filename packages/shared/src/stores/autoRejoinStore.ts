import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { browserStorage } from '../utils/browserStorage';

interface AutoRejoinPreference {
  enabled: boolean;
  setEnabled: (enabled: boolean) => void;
}

export const useAutoRejoinStore = create<AutoRejoinPreference>()(
  persist(
    (set) => ({ enabled: false, setEnabled: (enabled) => set({ enabled }) }),
    {
      name: 'zoff-auto-rejoin',
      storage: createJSONStorage(() => browserStorage),
    },
  ),
);
