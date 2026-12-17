import { useFetcher } from '@kasperrt/smolter/preact';
import type { Providers, RoomV2 } from '@vibes/models';
import { useEffect, useRef } from 'preact/hooks';
import { desktopBridge } from '../../../utils/desktopBridge';
import type { RoomActionData } from '../utils/actions/clientAction';
import { resolveRoomProviders } from '../utils/desktopAddSearch';
import {
  createDesktopLauncher,
  type LauncherRoom,
} from '../utils/desktopLauncher';

interface DesktopLauncherProps {
  room: RoomV2;
  providers: Providers;
  canAdd: boolean;
  canSkip: boolean;
  hasItem: boolean;
  isSkipping: boolean;
  skip: () => Promise<{ data?: unknown; error?: Error }>;
}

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
  const search = useFetcher<RoomActionData>();
  const queue = useFetcher<RoomActionData>();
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
      const fetcher = action === 'add' ? queue : search;
      return fetcher.submit(
        { ...body },
        {
          action: `/${encodeURIComponent(room.id)}`,
          encType: 'application/json',
          method: 'post',
        },
      );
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
