import { safeWrapAsync } from '@vibes/shared';
import { useRequest } from '@vibes/shared/use-request';
import { useEffect } from 'react';
import { useCastChannel } from 'react-native-google-cast';
import { useRoomSession } from '@/providers/app-provider';
import { useThemePreference } from '@/providers/theme-provider';
import { updateCast } from '@/requests/update-cast';

const castNamespace = 'urn:x-cast:com.vibez.cast';

export function useRoomCast() {
  const [{ resolvedScheme }] = useThemePreference();
  const { roomId } = useRoomSession();
  const [cancel, submit] = useRequest(updateCast, roomId);
  const channel = useCastChannel(castNamespace);

  useEffect(() => {
    if (!channel || !roomId) return;

    const joinRoom = async () => {
      const result = await submit(roomId);

      if (!result?.data) return;

      await safeWrapAsync(
        channel.sendMessage({
          action: 'joinRoom',
          roomId,
          castToken: result.data.token,
          theme: resolvedScheme,
          timestamp: Date.now(),
        }),
      );
    };
    void joinRoom();

    return cancel;
  }, [cancel, channel, resolvedScheme, roomId, submit]);
}
