import {
  ActiveRoomKeepAwake,
  PersistentRoomPlayer,
} from '@/components/persistent-room-player';
import { usePlaybackSession, useRoomSession } from '@/providers/app-provider';
import { PhoneNavigationProvider } from '@/providers/phone-navigation-provider';
import { AppTabs } from './app-tabs';
import { DeviceOrientationLock } from './device-orientation-lock';
import { FloatingAddPlaylistItemButton } from './floating-add-button';
import { MobileAnalytics } from './mobile-analytics';
import { PhoneNavigation } from './phone-navigation';
import { TabletTopNavigation } from './tablet-top-navigation';

export function RoomRuntime() {
  const { controllerRemote, room } = useRoomSession();
  const { playerEnabled, playerPreferenceLoaded } = usePlaybackSession();
  const hasActiveSession = Boolean(room || controllerRemote?.roomId);

  return (
    <PhoneNavigationProvider>
      {hasActiveSession && playerPreferenceLoaded && playerEnabled && (
        <ActiveRoomKeepAwake />
      )}
      <MobileAnalytics>
        {room && playerPreferenceLoaded && playerEnabled && (
          <PersistentRoomPlayer />
        )}
      </MobileAnalytics>
      <DeviceOrientationLock />
      <AppTabs />
      <PhoneNavigation />
      <TabletTopNavigation />
      <FloatingAddPlaylistItemButton />
    </PhoneNavigationProvider>
  );
}
