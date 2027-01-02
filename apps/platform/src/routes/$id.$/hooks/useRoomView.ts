import {
  useFetcher,
  useNavigate,
  useRevalidator,
  useSearchParams,
} from '@kasperrt/smolter/preact';
import type { RoomSessionData } from '@vibes/models';
import {
  safeWrapAsync,
  showToast,
  usePlaybackStore,
  useQueueStore,
  useRoomStore,
} from '@vibes/shared';
import {
  createRoomShareDescription,
  createRoomShareTitle,
} from '@vibes/ui/shared';
import { useLiveRoom } from '@vibes/ui/web/room';
import { useCallback, useEffect, useRef } from 'preact/hooks';
import { useRemoteControl } from '../../../components/remote/RemoteControlProvider';
import { retainRoomData } from '../utils/roomPanel';
import { useRoomCommand } from './useRoomCommand';
import { useRoomPanel } from './useRoomPanel';

export function useRoomView(session: RoomSessionData, minimized: boolean) {
  const id = session.room.id;
  useEffect(() => retainRoomData(session), [session]);
  const panels = useRoomPanel(id, minimized);
  const adminCommand = useRoomCommand(id);
  const { setMachineRoomId } = useRemoteControl();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const setPartyScreen = useCallback(
    (open: boolean) => {
      const next = new URLSearchParams(searchParams);
      if (open) {
        next.set('view', 'party');
        navigate(`/${encodeURIComponent(id)}?${next}`, {
          replace: true,
          preventScrollReset: true,
        });
        return;
      }
      next.delete('view');
      setSearchParams(next, { replace: true });
    },
    [id, navigate, searchParams, setSearchParams],
  );
  const revalidateRoute = useRevalidator();
  const sessionFetcher = useFetcher<RoomSessionData>();
  const minimizedRef = useRef(minimized);
  minimizedRef.current = minimized;
  const revalidate = useCallback(() => {
    if (!minimizedRef.current) return revalidateRoute();
    return sessionFetcher.load(
      `/resources/players?room=${encodeURIComponent(id)}`,
    );
  }, [id, revalidateRoute, sessionFetcher]);
  useEffect(() => {
    const fresh = sessionFetcher.data;
    if (!fresh || fresh.room.id !== id) return;
    useRoomStore.getState().setRoom(fresh.room);
    useQueueStore.getState().setPlaylistItems(fresh.playlistItems);
    if (fresh.playback)
      usePlaybackStore
        .getState()
        .setPlaybackState(fresh.playback, fresh.room.mode);
  }, [id, sessionFetcher.data]);

  const view = useLiveRoom({
    session,
    minimized,
    panels,
    adminCommand,
    setMachineRoomId,
    refresh: revalidate,
    isPartyScreen: !minimized && searchParams.get('view') === 'party',
    setPartyScreen,
  });

  const { currentPlaylistItem, displayRoom, shareUrl, usersCount } = view;
  const { open } = panels;
  const shareTitle = createRoomShareTitle(
    displayRoom.name,
    currentPlaylistItem,
  );
  const shareText = createRoomShareDescription(
    displayRoom.name,
    currentPlaylistItem,
    usersCount,
    displayRoom.roomType,
  );

  useEffect(() => {
    if (!minimized) document.title = shareTitle;
  }, [minimized, shareTitle]);

  const handleShareRoom = useCallback(async () => {
    if (!shareUrl) return;

    if (navigator.share) {
      const [err] = await safeWrapAsync(
        navigator.share({
          title: shareTitle,
          text: shareText,
          url: shareUrl,
        }),
      );

      if (!err) {
        open('');

        return;
      }

      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
    }

    const [err] = await safeWrapAsync(navigator.clipboard.writeText(shareUrl));

    if (err) {
      showToast('Could not share this room. Please try again.', 'error');

      return;
    }

    showToast('Share link copied!', 'success');
    open('');
  }, [shareText, shareTitle, shareUrl, open]);

  return { ...view, handleShareRoom };
}
