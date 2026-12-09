import { useNavigate } from '@kasperrt/smolter/preact';
import { classNames } from '@vibes/shared';
import { useCallback } from 'preact/hooks';
import {
  toolButton,
  toolButtonActive,
  toolIdle,
} from '../../../components/desktop/desktopStyles';
import {
  LibraryIcon,
  type LibraryIconName,
} from '../../../components/desktop/LibraryIcon';
import { useDesktopUiStore } from '../../../stores/desktopUiStore';
import { useRoomPanel } from '../hooks/useRoomPanel';

export type InspectorTab = 'queue' | 'chat' | 'people';

const tabs: readonly [InspectorTab, LibraryIconName, string, string][] = [
  ['queue', 'queue', 'Up Next', '⌥⌘1'],
  ['chat', 'chat', 'Chat', '⌥⌘2'],
  ['people', 'people', 'People', '⌥⌘3'],
];

/**
 * Switches the right inspector between Up Next, Chat and People, or hides it
 * when the active tab is chosen again (the Apple Music / Spotify pattern).
 */
export function useInspectorTab(roomId: string) {
  const navigate = useNavigate();
  const { chatOpen, peopleOpen, panel } = useRoomPanel(roomId);
  const inspectorOpen = useDesktopUiStore((state) => state.inspectorOpen);
  const setInspectorOpen = useDesktopUiStore((state) => state.setInspectorOpen);
  const active: InspectorTab = peopleOpen
    ? 'people'
    : chatOpen
      ? 'chat'
      : 'queue';

  const select = useCallback(
    (tab: InspectorTab) => {
      if (inspectorOpen && active === tab) {
        setInspectorOpen(false);
        return;
      }
      setInspectorOpen(true);
      if (active === tab) return;
      // Keep any open page (add, settings, share) while switching tabs.
      const page =
        panel === 'chat' || panel === 'people' || panel === ''
          ? ''
          : `/${panel}`;
      const prefix = tab === 'queue' ? '' : `/${tab}`;
      void navigate(
        `/${encodeURIComponent(roomId)}${prefix}${page}${window.location.search}`,
        { replace: true, preventScrollReset: true },
      );
    },
    [active, inspectorOpen, navigate, panel, roomId, setInspectorOpen],
  );

  return { active, inspectorOpen, select };
}

interface DesktopInspectorTogglesProps {
  roomId: string;
}

export function DesktopInspectorToggles({
  roomId,
}: DesktopInspectorTogglesProps) {
  const { active, inspectorOpen, select } = useInspectorTab(roomId);

  return (
    <div className="flex items-center gap-0.5">
      {tabs.map(([tab, icon, label, shortcut]) => {
        const pressed = inspectorOpen && active === tab;
        return (
          <button
            key={tab}
            type="button"
            aria-label={label}
            aria-pressed={pressed}
            title={`${label} (${shortcut})`}
            onClick={() => select(tab)}
            className={classNames(
              toolButton,
              pressed ? toolButtonActive : toolIdle,
              pressed && 'text-pink-700 dark:text-primary-light',
            )}
          >
            <LibraryIcon name={icon} />
          </button>
        );
      })}
    </div>
  );
}
