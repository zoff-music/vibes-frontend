import { safeWrapAsync, showToast } from '@vibes/shared';
import {
  AccountSettings,
  DeviceAppearance,
  FormRow,
  FormSection,
  PushButton,
  Switch,
  useDeviceDefaultsRestore,
} from '@vibes/ui/web';
import { useEffect, useState } from 'preact/compat';
import { useAppRootData } from '../../root/clientRootData';
import { useAutoRejoinStore } from '../../stores/autoRejoinStore';
import { useDesktopUiStore } from '../../stores/desktopUiStore';
import { usePersistentPlayerStore } from '../../stores/persistentPlayerStore';
import { useRoomLibraryStore } from '../../stores/roomLibraryStore';
import {
  type DesktopSettings,
  desktopBridge,
  desktopShortcut,
} from '../../utils/desktopBridge';

interface ShortcutRow {
  readonly label: string;
  readonly description: string;
  readonly keys: readonly string[];
}

const navigationShortcuts: readonly ShortcutRow[] = [
  {
    label: 'Open Settings',
    description: 'Open or focus Zoff Settings from anywhere.',
    keys: ['⌘', ','],
  },
  {
    label: 'Room Settings',
    description: 'Jump directly to the current room’s settings.',
    keys: ['⇧', '⌘', ','],
  },
  {
    label: 'Find Rooms',
    description: 'Focus the library search bar.',
    keys: ['⌘', 'F'],
  },
  {
    label: 'Toggle Sidebar',
    description: 'Show or hide the left library sidebar.',
    keys: ['⇧', '⌘', 'L'],
  },
  {
    label: 'Toggle Inspector',
    description: 'Show or hide Up Next, Chat, and People.',
    keys: ['⌥', '⌘', '0'],
  },
  {
    label: 'Library',
    description: 'Return to Discover and your room library.',
    keys: ['⌘', 'L'],
  },
  {
    label: 'New Room',
    description: 'Create a new music or watch room.',
    keys: ['⌘', 'N'],
  },
];

const playbackShortcuts: readonly ShortcutRow[] = [
  {
    label: 'Add Song or Video',
    description: 'Open the Add modal inside the active room.',
    keys: ['⌘', 'K'],
  },
  {
    label: 'Favourite Room',
    description: 'Pin or unpin the current room in Favourites.',
    keys: ['⌘', 'D'],
  },
  {
    label: 'Resume Last Room',
    description: 'Reopen your most recent room and resume playback.',
    keys: ['⇧', '⌘', 'P'],
  },
  {
    label: 'Copy Room Link',
    description: 'Copy the current room’s share URL to the clipboard.',
    keys: ['⇧', '⌘', 'C'],
  },
  {
    label: 'Search in Settings',
    description: 'Filter settings while the Settings modal is open.',
    keys: ['/'],
  },
  {
    label: 'Close Modal',
    description: 'Close Settings or Add Song and return to your workspace.',
    keys: ['Esc'],
  },
];

/** Tracks whether local desktop preferences differ from defaults and restores them. */
export function useDesktopDefaultsRestore() {
  const device = useDeviceDefaultsRestore();
  const autoRejoin = useAutoRejoinStore((state) => state.enabled);
  const setAutoRejoin = useAutoRejoinStore((state) => state.setEnabled);
  const persistentPlayer = usePersistentPlayerStore((state) => state.enabled);
  const setPersistentPlayer = usePersistentPlayerStore(
    (state) => state.setEnabled,
  );
  const sidebarOpen = useDesktopUiStore((state) => state.sidebarOpen);
  const setSidebarOpen = useDesktopUiStore((state) => state.setSidebarOpen);
  const inspectorOpen = useDesktopUiStore((state) => state.inspectorOpen);
  const setInspectorOpen = useDesktopUiStore((state) => state.setInspectorOpen);

  const matchCoverColor = useDesktopUiStore((state) => state.matchCoverColor);
  const setMatchCoverColor = useDesktopUiStore(
    (state) => state.setMatchCoverColor,
  );

  const hasChanges =
    matchCoverColor ||
    device.hasChanges ||
    !autoRejoin ||
    persistentPlayer ||
    !sidebarOpen ||
    !inspectorOpen;

  const restore = () => {
    setMatchCoverColor(false);
    setAutoRejoin(true);
    setPersistentPlayer(false);
    setSidebarOpen(true);
    setInspectorOpen(true);
    device.restore();
  };

  return { hasChanges, restore };
}

/** Loads and updates native Tauri desktop settings via window.zoffDesktop. */
function useDesktopSystemSettings() {
  const [mounted, setMounted] = useState(false);
  const [settings, setSettings] = useState<DesktopSettings | null>(null);

  useEffect(() => {
    setMounted(true);
    const bridge = desktopBridge();
    if (!bridge) return;
    let active = true;
    const refresh = async () => {
      const [, next] = await safeWrapAsync(bridge.settings());
      if (active && next) setSettings(next);
    };
    void refresh();
    // Accessibility is granted in System Settings; recheck on return.
    window.addEventListener('focus', refresh);
    return () => {
      active = false;
      window.removeEventListener('focus', refresh);
    };
  }, []);

  const update = async (
    patch: Partial<Omit<DesktopSettings, 'mediaKeysTrusted'>>,
  ) => {
    const bridge = desktopBridge();
    if (!bridge) return;
    const [error, next] = await safeWrapAsync(bridge.updateSettings(patch));
    if (error || !next) {
      showToast('Could not update desktop settings', 'error');
      return;
    }
    setSettings(next);
  };

  return [mounted ? settings : null, update] as const;
}

interface SettingsVariantProps {
  web?: boolean;
}

/** Settings › General: your profile name, desktop integration, and library summary. */
export function GeneralSettings({ web = false }: SettingsVariantProps) {
  const rootData = useAppRootData();
  const initialProfile = rootData?.sessionProfile ?? null;
  return (
    <>
      <AccountSettings
        profilePath="/resources/profiles"
        initialProfile={initialProfile}
      />
      <DesktopSystemSettings />
      <LibrarySettings web={web} />
    </>
  );
}

export function LibrarySettings({ web = false }: SettingsVariantProps) {
  const rooms = useRoomLibraryStore((state) => state.rooms);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const recentCount = mounted
    ? rooms.filter((entry) => entry.visitedAt > 0).length
    : 0;
  const favouriteCount = mounted
    ? rooms.filter((entry) => entry.favourite).length
    : 0;
  const adminCount = mounted ? rooms.filter((entry) => entry.admin).length : 0;

  return (
    <FormSection
      title="Local Library"
      description="Saved privately on this device alongside your persistent Zoff session cookies."
    >
      <FormRow
        label="Recent rooms"
        description={
          web
            ? 'Rooms you have visited in this browser.'
            : 'Rooms you have visited from Zoff Desktop.'
        }
      >
        <span className="text-theme-muted text-ui tabular-nums">
          {recentCount}
        </span>
      </FormRow>
      <FormRow
        label="Favourite rooms"
        description={
          web
            ? 'Pinned in your Favourites tab for one-click access.'
            : 'Pinned in your sidebar for one-click access.'
        }
      >
        <span className="text-theme-muted text-ui tabular-nums">
          {favouriteCount}
        </span>
      </FormRow>
      <FormRow
        label="My rooms"
        description="Rooms where this device has remembered admin access."
      >
        <span className="text-theme-muted text-ui tabular-nums">
          {adminCount}
        </span>
      </FormRow>
    </FormSection>
  );
}

/** Settings › Appearance: theme cards and desktop workspace panels. */
export function AppearanceSettings({ web = false }: SettingsVariantProps) {
  const matchCoverColor = useDesktopUiStore((state) => state.matchCoverColor);
  const setMatchCoverColor = useDesktopUiStore(
    (state) => state.setMatchCoverColor,
  );
  const sidebarOpen = useDesktopUiStore((state) => state.sidebarOpen);
  const setSidebarOpen = useDesktopUiStore((state) => state.setSidebarOpen);
  const inspectorOpen = useDesktopUiStore((state) => state.inspectorOpen);
  const setInspectorOpen = useDesktopUiStore((state) => state.setInspectorOpen);
  return (
    <DeviceAppearance
      themeOptions={
        <FormRow
          id="setting-artwork"
          label="Match cover tint color"
          description="Tint the app using the current track’s artwork."
        >
          <Switch
            label="Match cover tint color"
            checked={matchCoverColor}
            onChange={setMatchCoverColor}
          />
        </FormRow>
      }
      workspaceOptions={
        !web && (
          <>
            <FormRow
              id="setting-sidebar"
              label="Show sidebar"
              description="Keep Discover, Recent, Favourites, and My Rooms pinned on the left."
            >
              <Switch
                label="Show sidebar"
                checked={sidebarOpen}
                onChange={setSidebarOpen}
              />
            </FormRow>
            <FormRow
              id="setting-inspector"
              label="Show inspector"
              description="Display Up Next, Chat, and People alongside the player."
            >
              <Switch
                label="Show inspector"
                checked={inspectorOpen}
                onChange={setInspectorOpen}
              />
            </FormRow>
          </>
        )
      }
    />
  );
}

/** Settings › Playback: how rooms play on this device. */
export function PlaybackSettings() {
  const autoRejoin = useAutoRejoinStore((state) => state.enabled);
  const setAutoRejoin = useAutoRejoinStore((state) => state.setEnabled);
  const persistentPlayer = usePersistentPlayerStore((state) => state.enabled);
  const setPersistentPlayer = usePersistentPlayerStore(
    (state) => state.setEnabled,
  );

  return (
    <>
      <FormSection
        title="Rooms"
        description="Choose how Zoff handles playback when you move between rooms."
      >
        <FormRow
          id="setting-floating-player"
          label="Floating player"
          description="Pop out a floating window above every app when you leave a room. Off keeps playback in an in-app mini player."
        >
          <Switch
            label="Floating player"
            checked={persistentPlayer}
            onChange={setPersistentPlayer}
          />
        </FormRow>
        <FormRow
          id="setting-auto-rejoin"
          label="Rejoin when you come back"
          description="Reopening a room you just left drops you straight back in."
        >
          <Switch
            label="Rejoin when you come back"
            checked={autoRejoin}
            onChange={setAutoRejoin}
          />
        </FormRow>
      </FormSection>

      <MediaKeySettings />
    </>
  );
}

function DesktopSystemSettings() {
  const [settings, update] = useDesktopSystemSettings();
  const bridge = settings ? desktopBridge() : null;
  if (!bridge || !settings) return null;

  const isMac = bridge.platform.includes('Mac');

  return (
    <FormSection
      title="Desktop"
      description="Choose how Zoff starts and stays available."
    >
      {!isMac && (
        <FormRow
          id="setting-tray-icon"
          label="Show system tray icon"
          description="Keep a Zoff icon in the system tray with a Now Playing popover."
        >
          <Switch
            label="Show system tray icon"
            checked={settings.trayIcon ?? true}
            onChange={(trayIcon) => void update({ trayIcon })}
          />
        </FormRow>
      )}
      <FormRow
        id="setting-open-at-login"
        label="Open at login"
        description="Zoff starts in the background, ready for the play key."
      >
        <Switch
          label="Open at login"
          checked={settings.openAtLogin}
          onChange={(openAtLogin) => void update({ openAtLogin })}
        />
      </FormRow>
    </FormSection>
  );
}

function MediaKeySettings() {
  const [settings, update] = useDesktopSystemSettings();
  const bridge = settings ? desktopBridge() : null;
  if (!bridge || !settings) return null;

  return (
    <FormSection
      title="Media Keys"
      footer="As the default player, Zoff answers media keys even when another app played last."
    >
      <FormRow
        id="setting-default-player"
        label="Use Zoff as the default music player"
        description="The play key reopens your last room and starts playing. Next skips."
      >
        <Switch
          label="Use Zoff as the default music player"
          checked={settings.defaultPlayer}
          onChange={(defaultPlayer) => void update({ defaultPlayer })}
        />
      </FormRow>
      {settings.defaultPlayer && !settings.mediaKeysTrusted && (
        <FormRow
          label="Allow Zoff to use the media keys"
          description="macOS needs your OK in Privacy & Security › Accessibility before an app can answer the play key."
        >
          <PushButton onClick={() => void bridge.openAccessibilitySettings()}>
            Open Privacy Settings…
          </PushButton>
        </FormRow>
      )}
      {settings.defaultPlayer && settings.mediaKeysTrusted && (
        <FormRow
          label="Media keys"
          description="Play, pause and next go to Zoff."
        >
          <span className="dark:text-secondary text-xs font-medium text-cyan-800">
            On
          </span>
        </FormRow>
      )}
    </FormSection>
  );
}

/** Settings › Shortcuts: keyboard shortcut reference for Zoff Desktop. */
export function ShortcutsSettings() {
  return (
    <>
      <FormSection
        id="setting-shortcuts-navigation"
        title="Navigation"
        description="Move around the desktop app without reaching for the mouse."
      >
        {navigationShortcuts.map((shortcut) => (
          <FormRow
            key={shortcut.label}
            label={shortcut.label}
            description={shortcut.description}
          >
            <ShortcutKeys keys={shortcut.keys} />
          </FormRow>
        ))}
      </FormSection>

      <FormSection
        id="setting-shortcuts-playback"
        title="Room & Settings"
        description="Quick actions while inside a room or browsing settings."
      >
        {playbackShortcuts.map((shortcut) => (
          <FormRow
            key={shortcut.label}
            label={shortcut.label}
            description={shortcut.description}
          >
            <ShortcutKeys keys={shortcut.keys} />
          </FormRow>
        ))}
      </FormSection>
    </>
  );
}

interface ShortcutKeysProps {
  keys: readonly string[];
}

function ShortcutKeys({ keys }: ShortcutKeysProps) {
  return (
    <span className="inline-flex items-center gap-1">
      {keys.map((key) => (
        <kbd
          key={key}
          className="border-theme bg-theme-elevated text-theme-muted inline-flex min-w-6 items-center justify-center rounded-md border px-1.5 py-0.5 font-mono text-xs shadow-2xs"
        >
          {desktopShortcut(key)}
        </kbd>
      ))}
    </span>
  );
}
