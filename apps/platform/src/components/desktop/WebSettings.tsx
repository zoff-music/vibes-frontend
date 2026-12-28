import type { SessionProfile } from '@vibes/models';
import type { SettingsSearchItem, SettingsTab } from '@vibes/ui/shared';
import { type SettingsRoom, WebSettingsDialog } from '@vibes/ui/web';
import type { ComponentChildren } from 'preact';
import { useEffect } from 'preact/compat';
import { useAppRootData } from '../../root/clientRootData';
import { useDesktopUiStore } from '../../stores/desktopUiStore';
import { platformSettingsSearchItems } from '../../utils/desktopSettings';
import { AgentSettings } from './AgentSettings';
import {
  AppearanceSettings,
  LibrarySettings,
  PlaybackSettings,
  useDesktopDefaultsRestore,
} from './DesktopPreferences';

interface WebSettingsProps {
  initialProfile?: SessionProfile | null;
  roomSearchItems?: readonly SettingsSearchItem[];
  tab: SettingsTab;
  room: SettingsRoom | null;
  onClose: () => void;
  children?: ComponentChildren;
}

const webSettingsSearchItems: readonly SettingsSearchItem[] = [
  ...platformSettingsSearchItems,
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
  const defaults = useDesktopDefaultsRestore();
  useEffect(() => useDesktopUiStore.getState().hydrate(), []);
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
      appearance={<AppearanceSettings web />}
      playback={<PlaybackSettings />}
      agents={(active) => <AgentSettings active={active} />}
    >
      {children}
    </WebSettingsDialog>
  );
}
