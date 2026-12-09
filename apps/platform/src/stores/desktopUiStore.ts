import { safeWrap } from '@vibes/shared';
import { create } from 'zustand';
import type { SettingsTab } from '../utils/desktopSettings';

interface DesktopUiState {
  matchCoverColor: boolean;
  setMatchCoverColor: (enabled: boolean) => void;
  sidebarOpen: boolean;
  inspectorOpen: boolean;
  hydrated: boolean;
  hydrate: () => void;
  setSidebarOpen: (open: boolean) => void;
  toggleSidebar: () => void;
  setInspectorOpen: (open: boolean) => void;
  toggleInspector: () => void;
  /** Floating Settings modal when opened outside a room route. */
  settingsModal: SettingsTab | null;
  openSettings: (tab?: SettingsTab) => void;
  closeSettings: () => void;
  /** Query typed into a room's toolbar "Add" field; drives the Add page. */
  addQuery: string;
  setAddQuery: (query: string) => void;
  /** Set by "Resume Last Room" so the room starts playing once it loads. */
  resumePlayback: boolean;
  setResumePlayback: (resume: boolean) => void;
  /** The room playing in the floating player window, while it is open. */
  floatingRoom: { id: string; name: string } | null;
  setFloatingRoom: (room: { id: string; name: string } | null) => void;
  /** Incremented by Cmd/Ctrl+F inside a room to open and focus queue search. */
  queueSearchNonce: number;
  requestQueueSearch: () => void;
}

const STORAGE_KEY = 'zoff-desktop-ui';

interface PersistedDesktopUi {
  sidebarOpen?: boolean;
  inspectorOpen?: boolean;
}

function readPersisted(): PersistedDesktopUi {
  const [, raw] = safeWrap(() => localStorage.getItem(STORAGE_KEY));
  if (!raw) return {};

  const [, parsed] = safeWrap(() => JSON.parse(raw) as PersistedDesktopUi);
  return parsed && typeof parsed === 'object' ? parsed : {};
}

function writePersisted(sidebarOpen: boolean, inspectorOpen: boolean) {
  safeWrap(() =>
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ sidebarOpen, inspectorOpen }),
    ),
  );
}

export const useDesktopUiStore = create<DesktopUiState>((set, get) => ({
  matchCoverColor: false,
  setMatchCoverColor: (matchCoverColor) => {
    set({ matchCoverColor });
    safeWrap(() =>
      localStorage.setItem(
        'zoff-desktop-artwork-mode',
        matchCoverColor ? 'matching' : 'off',
      ),
    );
  },
  sidebarOpen: true,
  inspectorOpen: true,
  hydrated: false,
  settingsModal: null,
  openSettings: (tab = 'general') => set({ settingsModal: tab }),
  closeSettings: () => set({ settingsModal: null }),
  addQuery: '',
  setAddQuery: (addQuery) => set({ addQuery }),
  resumePlayback: false,
  setResumePlayback: (resumePlayback) => set({ resumePlayback }),
  floatingRoom: null,
  setFloatingRoom: (floatingRoom) => set({ floatingRoom }),
  queueSearchNonce: 0,
  requestQueueSearch: () => {
    const nextInspectorOpen = true;
    if (!get().inspectorOpen) {
      writePersisted(get().sidebarOpen, nextInspectorOpen);
    }
    set((state) => ({
      inspectorOpen: nextInspectorOpen,
      queueSearchNonce: state.queueSearchNonce + 1,
    }));
  },
  hydrate: () => {
    if (get().hydrated) return;
    const saved = readPersisted();
    const [, mode] = safeWrap(() =>
      localStorage.getItem('zoff-desktop-artwork-mode'),
    );
    set({
      hydrated: true,
      matchCoverColor:
        mode === 'matching' || mode === 'analogous' || mode === 'complementary',
      sidebarOpen: saved.sidebarOpen ?? true,
      inspectorOpen: saved.inspectorOpen ?? true,
    });
  },
  setSidebarOpen: (open) => {
    set({ sidebarOpen: open });
    writePersisted(open, get().inspectorOpen);
  },
  toggleSidebar: () => {
    const next = !get().sidebarOpen;
    set({ sidebarOpen: next });
    writePersisted(next, get().inspectorOpen);
  },
  setInspectorOpen: (open) => {
    set({ inspectorOpen: open });
    writePersisted(get().sidebarOpen, open);
  },
  toggleInspector: () => {
    const next = !get().inspectorOpen;
    set({ inspectorOpen: next });
    writePersisted(get().sidebarOpen, next);
  },
}));
