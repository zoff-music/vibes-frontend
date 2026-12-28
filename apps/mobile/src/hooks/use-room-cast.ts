import { safeWrapAsync } from '@vibes/shared';
import { useMutation } from '@vibes/shared/use-request';
import { useEffect } from 'react';
import { useCastChannel } from 'react-native-google-cast';
import { useRoomSession } from '@/providers/app-provider';
import { useThemePreference } from '@/providers/theme-provider';
import { updateCast } from '@/requests/update-cast';

const castNamespace = 'urn:x-cast:com.vibez.cast';

export function useRoomCast() {
  const [{ resolvedScheme }] = useThemePreference();
  const { roomId } = useRoomSession();
  const [, submit] = useMutation(updateCast, {
    roomId,
  });
  const channel = useCastChannel(castNamespace);

  useEffect(() => {
    if (!channel || !roomId) return;

    let active = true;
    const joinRoom = async () => {
      const result = await submit();

      if (!active || !result.data) return;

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

    return () => {
      active = false;
    };
  }, [channel, resolvedScheme, roomId, submit]);
}
