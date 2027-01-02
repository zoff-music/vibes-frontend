import {
  useArtworkStore,
  useAutoRejoinStore,
  usePersistentPlayerStore,
  useRoomLibraryStore,
} from '@vibes/shared/room-library';
import { useEffect, useState } from 'preact/hooks';
import { FormRow, FormSection, Switch } from './controls';
import { useDeviceDefaultsRestore } from './DeviceAppearance';

export function usePlayerDefaults(autoRejoinDefault = false) {
  const device = useDeviceDefaultsRestore();
  const autoRejoin = useAutoRejoinStore((state) => state.enabled);
  const persistent = usePersistentPlayerStore((state) => state.enabled);
  const artwork = useArtworkStore((state) => state.enabled);
  const hasChanges =
    artwork ||
    device.hasChanges ||
    autoRejoin !== autoRejoinDefault ||
    persistent;
  function restore() {
    useArtworkStore.getState().setEnabled(false);
    useAutoRejoinStore.getState().setEnabled(autoRejoinDefault);
    usePersistentPlayerStore.getState().setEnabled(false);
    device.restore();
  }
  return { hasChanges, restore };
}

export function ArtworkSetting() {
  const matchCoverColor = useArtworkStore((state) => state.enabled);
  const setMatchCoverColor = useArtworkStore((state) => state.setEnabled);
  return (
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
  );
}

interface SettingsVariantProps {
  web?: boolean;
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

interface PlaybackSettingsProps {
  floating?: boolean;
}
export function PlaybackSettings({ floating = false }: PlaybackSettingsProps) {
  const autoRejoin = useAutoRejoinStore((state) => state.enabled);
  const setAutoRejoin = useAutoRejoinStore((state) => state.setEnabled);
  const persistentPlayer = usePersistentPlayerStore((state) => state.enabled);
  const setPersistentPlayer = usePersistentPlayerStore(
    (state) => state.setEnabled,
  );

  return (
    <FormSection
      title="Rooms"
      description="Choose how Zoff handles playback when you move between rooms."
    >
      <FormRow
        id="setting-floating-player"
        label={floating ? 'Floating player' : 'Keep playing while browsing'}
        description={
          floating
            ? 'Pop out a floating window above every app when you leave a room. Off keeps playback in an in-app mini player.'
            : 'Keep the room playing in a mini player when you open another page.'
        }
      >
        <Switch
          label={floating ? 'Floating player' : 'Keep playing while browsing'}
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
  );
}
