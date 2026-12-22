import { useFetcher } from '@kasperrt/smolter/preact';
import { useQueueStore } from '@vibes/shared';
import { useCallback, useEffect, useState } from 'preact/compat';
import { embedBasePath } from '../../../utils/platformPaths';
import type { EmbedQueuePage } from '../clientLoader';
import type { EmbedLoaderData } from '../loader';
import { embedQueuePageSize } from '../utils/queue';

export function useEmbedQueue(loader: EmbedLoaderData, visible: boolean) {
  const { roomId, options } = loader;
  const { load, data, state } = useFetcher<EmbedQueuePage>();
  const [total, setTotal] = useState(loader.queueTotal);
  const [dirty, setDirty] = useState(false);
  const setItems = useQueueStore((s) => s.setPlaylistItems);
  const request = useCallback(
    (from: number, to: number) => {
      const path = `${embedBasePath}/${encodeURIComponent(roomId)}`;
      void load(`${path}?from=${from}&to=${to}`);
    },
    [load, roomId],
  );
  const refresh = useCallback(() => {
    if (options.playlist) setDirty(true);
  }, [options.playlist]);

  useEffect(() => {
    setTotal(loader.queueTotal);
    setItems(loader.playlistItems);
  }, [loader, setItems]);

  // A burst of imports, votes or playback changes needs one refresh of the
  // opened range. Keep the current rows while hidden or waiting for a page.
  useEffect(() => {
    if (!dirty || !visible || state !== 'idle' || !options.playlist) return;
    const timer = window.setTimeout(() => {
      setDirty(false);
      const count = useQueueStore.getState().playlistItems.length;
      request(1, Math.max(embedQueuePageSize, count));
    }, 350);
    return () => window.clearTimeout(timer);
  }, [dirty, visible, state, options.playlist, request]);

  useEffect(() => {
    if (data?.roomId !== roomId || !data.page) return;
    const { page } = data;
    if (page.reqFrom === 1) {
      setItems(page.data);
    } else {
      const items = useQueueStore.getState().playlistItems;
      // A vote or removal can move the page boundary during the request.
      if (
        page.reqFrom !== items.length + 1 ||
        page.data.some((next) => items.some((item) => next.id === item.id))
      ) {
        refresh();
        return;
      }
      setItems([...items, ...page.data]);
    }
    setTotal(page.total);
  }, [data, refresh, roomId, setItems]);

  const loadMore = useCallback(() => {
    const count = useQueueStore.getState().playlistItems.length;
    if (!visible || dirty || state !== 'idle' || count >= total) return;
    request(count + 1, count + embedQueuePageSize);
  }, [request, visible, dirty, state, total]);

  return {
    visible,
    total,
    loadMore,
    refresh,
    failed: data?.roomId === roomId && !data.page && state === 'idle',
  };
}
