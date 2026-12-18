import type { SettingsSearchItem, SettingsTab } from '@vibes/ui/shared';
import { type SettingsRoom, WebSettingsDialog } from '@vibes/ui/web';
import type { ComponentChildren } from 'preact';
import { useAppRootData } from '../../root/clientRootData';
import { platformSettingsSearchItems } from '../../utils/desktopSettings';
import { AgentSettings } from './AgentSettings';
import {
  AppearanceSettings,
  LibrarySettings,
  PlaybackSettings,
  useDesktopDefaultsRestore,
} from './DesktopPreferences';

interface WebSettingsProps {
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
  tab,
  room,
  onClose,
  children,
}: WebSettingsProps) {
  const rootData = useAppRootData();
  const defaults = useDesktopDefaultsRestore();
  return (
    <WebSettingsDialog
      profilePath="/resources/profile"
      initialProfile={rootData?.sessionProfile ?? null}
      tab={tab}
      room={room}
      onClose={onClose}
      defaults={defaults}
      searchItems={webSettingsSearchItems}
      general={<LibrarySettings web />}
      appearance={<AppearanceSettings web />}
      playback={<PlaybackSettings />}
      agents={(active) => <AgentSettings active={active} />}
    >
      {children}
    </WebSettingsDialog>
  );
}
