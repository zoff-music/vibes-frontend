import { useFetcher } from '@kasperrt/smolter/preact';
import { displayNameMaxLength } from '@vibes/models/limits';
import { classNames, safeWrapAsync, showToast } from '@vibes/shared';
import { useChatPreferenceStore } from '@vibes/shared/chatPreferenceStore';
import { type ThemeId, useThemeStore } from '@vibes/shared/themeStore';
import { CheckIcon, CircleHalfIcon, MoonIcon, SunIcon } from '@vibes/ui/web';
import { useEffect, useRef, useState } from 'preact/compat';
import { useAppRootData } from '../../root/clientRootData';
import type { ProfileRouteData } from '../../routes/resources.profile/clientLoader';
import { useAutoRejoinStore } from '../../stores/autoRejoinStore';
import { useDesktopUiStore } from '../../stores/desktopUiStore';
import { usePersistentPlayerStore } from '../../stores/persistentPlayerStore';
import { useRoomLibraryStore } from '../../stores/roomLibraryStore';
import {
  type DesktopSettings,
  desktopBridge,
  desktopShortcut,
} from '../../utils/desktopBridge';
import {
  FormRow,
  FormSection,
  PushButton,
  Switch,
  textField,
} from './controls';
import { focusRing } from './desktopStyles';

interface ThemeCardOption {
  readonly id: ThemeId;
  readonly label: string;
  readonly caption: string;
}

const themeCards: readonly ThemeCardOption[] = [
  {
    id: 'auto',
    label: 'Auto',
    caption: 'Match system',
  },
  {
    id: 'light',
    label: 'Light',
    caption: 'Lavender light',
  },
  {
    id: 'dark',
    label: 'Dark',
    caption: 'Plum night',
  },
];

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
  const themeId = useThemeStore((state) => state.themeId);
  const setTheme = useThemeStore((state) => state.setTheme);
  const chatEnabled = useChatPreferenceStore((state) => state.enabled);
  const setChatEnabled = useChatPreferenceStore((state) => state.setEnabled);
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
    themeId !== 'auto' ||
    !chatEnabled ||
    !autoRejoin ||
    persistentPlayer ||
    !sidebarOpen ||
    !inspectorOpen;

  const restore = () => {
    setMatchCoverColor(false);
    setTheme('auto');
    setChatEnabled(true);
    setAutoRejoin(true);
    setPersistentPlayer(false);
    setSidebarOpen(true);
    setInspectorOpen(true);
    showToast('Restored default preferences', 'success');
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
  const fetcher = useFetcher<ProfileRouteData>();
  const [name, setName] = useState(initialProfile?.name ?? '');
  const savedName = useRef(initialProfile?.name ?? '');
  const wasSaving = useRef(false);

  useEffect(() => {
    if (!initialProfile && fetcher.state === 'idle' && !fetcher.data) {
      void fetcher.load('/resources/profile');
    }
  }, [fetcher, initialProfile]);

  useEffect(() => {
    const profile = fetcher.data?.profile;
    if (!profile) return;
    savedName.current = profile.name;
    setName(profile.name);
  }, [fetcher.data]);

  useEffect(() => {
    if (fetcher.state === 'submitting') {
      wasSaving.current = true;
      return;
    }
    if (fetcher.state !== 'idle' || !wasSaving.current) return;
    wasSaving.current = false;
    if (fetcher.data?.profile && !fetcher.data.error) {
      showToast('Name saved', 'success');
    }
  }, [fetcher.data, fetcher.state]);

  const saving = fetcher.state === 'submitting';
  const loading = fetcher.state === 'loading' && !initialProfile;
  const error = fetcher.data?.error;
  const dirty = name.trim() !== savedName.current && name.trim().length > 0;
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
    <>
      <FormSection
        title="Account"
        description="Saved in your local Zoff session and used across every room you join."
      >
        <div id="setting-display-name" tabIndex={-1} className="outline-none">
          <fetcher.Form
            method="post"
            action="/resources/profile"
            className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6"
          >
            <label htmlFor="desktop-display-name" className="min-w-0 flex-1">
              <span className="text-theme text-ui block font-medium">
                Display name
              </span>
              <span className="text-theme-muted text-caption mt-0.5 block leading-snug">
                Shown in room chat and each room’s People list.
              </span>
            </label>
            <div className="flex w-full shrink-0 items-center gap-2 sm:w-64">
              <input
                id="desktop-display-name"
                name="name"
                required
                maxLength={displayNameMaxLength}
                disabled={loading || saving}
                placeholder={loading ? 'Loading…' : 'Your name'}
                value={name}
                onInput={(event) => setName(event.currentTarget.value)}
                className={textField}
              />
              <PushButton
                type="submit"
                variant={dirty ? 'primary' : 'secondary'}
                disabled={!dirty || saving}
              >
                {saving ? 'Saving…' : 'Save'}
              </PushButton>
            </div>
          </fetcher.Form>
          {error && (
            <p role="alert" className="text-error px-4 pb-3 text-xs">
              {error}
            </p>
          )}
        </div>
        {web && (
          <FormRow
            label="AI agents"
            description="Connect an MCP client to this browser’s Zoff session."
          >
            <a
              className={classNames(
                'text-primary text-ui font-medium hover:underline',
                focusRing,
              )}
              href="/settings/agents"
            >
              Manage access
            </a>
          </FormRow>
        )}
      </FormSection>

      <DesktopSystemSettings />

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
    </>
  );
}

/** Settings › Appearance: theme cards and desktop workspace panels. */
export function AppearanceSettings({ web = false }: SettingsVariantProps) {
  const matchCoverColor = useDesktopUiStore((state) => state.matchCoverColor);
  const setMatchCoverColor = useDesktopUiStore(
    (state) => state.setMatchCoverColor,
  );
  const themeId = useThemeStore((state) => state.themeId);
  const setTheme = useThemeStore((state) => state.setTheme);
  const sidebarOpen = useDesktopUiStore((state) => state.sidebarOpen);
  const setSidebarOpen = useDesktopUiStore((state) => state.setSidebarOpen);
  const inspectorOpen = useDesktopUiStore((state) => state.inspectorOpen);
  const setInspectorOpen = useDesktopUiStore((state) => state.setInspectorOpen);
  const chatEnabled = useChatPreferenceStore((state) => state.enabled);
  const setChatEnabled = useChatPreferenceStore((state) => state.setEnabled);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const activeTheme = mounted ? themeId : null;

  return (
    <>
      <FormSection
        id="setting-theme"
        title="Theme"
        description="Choose how Zoff looks on this device."
      >
        <fieldset
          aria-label="Theme"
          className="m-0 grid grid-cols-3 gap-3 border-0 p-4"
        >
          {themeCards.map((card) => {
            const active = activeTheme === card.id;
            return (
              <button
                key={card.id}
                type="button"
                aria-pressed={active}
                onClick={() => setTheme(card.id)}
                className={classNames(
                  'group flex flex-col gap-2 rounded-xl border p-2.5 text-left transition-colors',
                  focusRing,
                  active &&
                    'border-primary bg-primary/8 dark:bg-primary/14 shadow-xs',
                  !active && 'border-theme bg-theme hover:bg-theme-hover',
                )}
              >
                <ThemePreviewSwatch mode={card.id} />
                <div className="flex items-center justify-between gap-1 px-0.5">
                  <div className="min-w-0">
                    <span className="text-theme text-ui flex items-center gap-1.5 font-medium">
                      {card.id === 'auto' && (
                        <CircleHalfIcon className="text-theme-muted size-3.5 shrink-0" />
                      )}
                      {card.id === 'light' && (
                        <SunIcon className="text-theme-muted size-3.5 shrink-0" />
                      )}
                      {card.id === 'dark' && (
                        <MoonIcon className="text-theme-muted size-3.5 shrink-0" />
                      )}
                      <span className="truncate">{card.label}</span>
                    </span>
                    <span className="text-theme-subtle text-caption block truncate">
                      {card.caption}
                    </span>
                  </div>
                  {active && (
                    <span className="bg-primary text-on-primary inline-flex size-4 shrink-0 items-center justify-center rounded-full">
                      <CheckIcon className="size-2.5" />
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </fieldset>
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
      </FormSection>

      <FormSection
        title="Workspace"
        description={
          web
            ? 'Control room interface preferences.'
            : 'Control which panels stay visible around the stage.'
        }
      >
        {!web && (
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
        )}
        {!web && (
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
        )}
        <FormRow
          id="setting-show-chat"
          label="Show chat"
          description="Enable the Chat tab inside the room inspector."
        >
          <Switch
            label="Show chat"
            checked={chatEnabled}
            onChange={setChatEnabled}
          />
        </FormRow>
      </FormSection>
    </>
  );
}

interface ThemePreviewSwatchProps {
  mode: ThemeId;
}

function ThemePreviewSwatch({ mode }: ThemePreviewSwatchProps) {
  return (
    <div
      aria-hidden="true"
      className="border-theme relative h-16 w-full overflow-hidden rounded-lg border"
    >
      {mode === 'light' && <LightSwatchPane className="size-full" />}
      {mode === 'dark' && <DarkSwatchPane className="size-full" />}
      {mode === 'auto' && (
        <div className="grid size-full grid-cols-2">
          <LightSwatchPane className="size-full" />
          <DarkSwatchPane className="size-full" />
        </div>
      )}
    </div>
  );
}

interface SwatchPaneProps {
  className?: string;
}

function LightSwatchPane({ className }: SwatchPaneProps) {
  return (
    <div
      className={classNames(
        'flex flex-col justify-between bg-purple-50 p-2',
        className,
      )}
    >
      <div className="flex items-center gap-1">
        <span className="bg-primary size-1.5 rounded-full" />
        <span className="h-1.5 w-8 rounded-full bg-purple-200" />
      </div>
      <div className="space-y-1">
        <div className="h-2 w-full rounded bg-white shadow-2xs" />
        <div className="flex gap-1">
          <div className="bg-primary h-1.5 w-5 rounded-full" />
          <div className="bg-secondary h-1.5 w-4 rounded-full" />
        </div>
      </div>
    </div>
  );
}

function DarkSwatchPane({ className }: SwatchPaneProps) {
  return (
    <div
      className={classNames(
        'bg-night flex flex-col justify-between p-2',
        className,
      )}
    >
      <div className="flex items-center gap-1">
        <span className="bg-primary size-1.5 rounded-full" />
        <span className="h-1.5 w-8 rounded-full bg-white/15" />
      </div>
      <div className="space-y-1">
        <div className="h-2 w-full rounded bg-white/10" />
        <div className="flex gap-1">
          <div className="bg-primary h-1.5 w-5 rounded-full" />
          <div className="bg-secondary h-1.5 w-4 rounded-full" />
        </div>
      </div>
    </div>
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
