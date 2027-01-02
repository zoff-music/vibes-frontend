import type { DesktopLauncherProps } from '@vibes/ui/web/room';
import { useEffect, useRef } from 'preact/hooks';
import { useRoomCommand } from '../../hooks/useRoomCommand';
import { resolveRoomProviders } from '../../utils/desktopAddSearch';
import { desktopBridge } from '../../utils/desktopBridge';
import {
  createDesktopLauncher,
  type LauncherRoom,
} from '../../utils/desktopLauncher';

/** Keep launcher searches independent of the Add dialog and pending mutations. */
export function DesktopLauncher({
  room,
  providers,
  canAdd,
  canSkip,
  hasItem,
  isSkipping,
  skip,
}: DesktopLauncherProps) {
  const search = useRoomCommand(room.id);
  const queue = useRoomCommand(room.id);
  const latest = useRef<LauncherRoom | null>(null);
  latest.current = {
    id: room.id,
    name: room.name,
    sources: resolveRoomProviders(
      room.roomType,
      providers,
      room.settings.enabledSources,
    ).enabled,
    canAdd,
    canSkip,
    hasItem,
    isSkipping,
    submit: (body, action) => {
      if (action === 'skip') return skip();
      const command = action === 'add' ? queue : search;
      return command.run(body);
    },
  };

  useEffect(() => {
    let mounted = true;
    const handle = createDesktopLauncher(() =>
      mounted ? latest.current : null,
    );
    const disconnect = desktopBridge()?.onLauncherRequest?.(handle);
    return () => {
      mounted = false;
      disconnect?.();
    };
  }, []);

  return null;
}
