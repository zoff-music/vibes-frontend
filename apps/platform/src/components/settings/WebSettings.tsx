import type { SessionProfile } from '@vibes/models';
import type { SettingsSearchItem, SettingsTab } from '@vibes/ui/shared';
import { playerSettingsSearchItems } from '@vibes/ui/shared';
import {
  ArtworkSetting,
  DeviceAppearance,
  LibrarySettings,
  PlaybackSettings,
  type SettingsRoom,
  usePlayerDefaults,
} from '@vibes/ui/web';
import { WebSettingsDialog } from '@vibes/ui/web/smolter';
import type { ComponentChildren } from 'preact';
import { useAppRootData } from '../../root/clientRootData';
import { AgentSettings } from './AgentSettings';

interface WebSettingsProps {
  initialProfile?: SessionProfile | null;
  roomSearchItems?: readonly SettingsSearchItem[];
  tab: SettingsTab;
  room: SettingsRoom | null;
  onClose: () => void;
  children?: ComponentChildren;
}

const webSettingsSearchItems: readonly SettingsSearchItem[] = [
  ...playerSettingsSearchItems,
  {
    id: 'setting-floating-player',
    tab: 'playback',
    title: 'Keep playing while browsing',
    description: 'Keep the current room in a mini player while browsing',
    keywords: ['mini player', 'persistent', 'background'],
  },
  {
    id: 'settings-section-agents',
    tab: 'agents',
    title: 'MCP server and agent key',
    description: 'Connect an MCP client and manage agent access.',
    keywords: ['server', 'url', 'key', 'token', 'permissions'],
  },
];

export function WebSettings({
  initialProfile,
  roomSearchItems,
  tab,
  room,
  onClose,
  children,
}: WebSettingsProps) {
  const rootData = useAppRootData();
  const defaults = usePlayerDefaults();

  const searchItems = roomSearchItems
    ? [
        ...webSettingsSearchItems.filter((item) => item.tab !== 'room'),
        ...roomSearchItems,
      ]
    : webSettingsSearchItems;
  return (
    <WebSettingsDialog
      profilePath="/resources/profiles"
      initialProfile={
        initialProfile === undefined
          ? (rootData?.sessionProfile ?? null)
          : initialProfile
      }
      tab={tab}
      room={room}
      onClose={onClose}
      defaults={defaults}
      searchItems={searchItems}
      general={<LibrarySettings web />}
      appearance={<DeviceAppearance themeOptions={<ArtworkSetting />} />}
      playback={<PlaybackSettings />}
      agents={(active) => <AgentSettings active={active} />}
    >
      {children}
    </WebSettingsDialog>
  );
}
