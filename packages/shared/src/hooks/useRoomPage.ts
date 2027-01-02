import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { PUBLIC_ROOM_PAGE_SIZE } from '../constants';
import type { RoomPageRequest, RoomPageResult } from '../requests';

type LoadRoomPage = (
  page: RoomPageRequest,
  signal: AbortSignal,
) => Promise<RoomPageResult>;

interface LoadedPage extends RoomPageResult {
  key: string;
  list: string;
  from: number;
}

interface PageRead {
  key: string;
  controller: AbortController;
  result: Promise<RoomPageResult>;
  expires: number;
}

const intentMs = 5_000;
const refreshMs = 60_000;

function roomPage({ saved, ...search }: RoomPageRequest) {
  const last = Math.max(
    0,
    Math.ceil((saved?.length ?? 0) / PUBLIC_ROOM_PAGE_SIZE) - 1,
  );
  const from = saved
    ? Math.min(search.from, last * PUBLIC_ROOM_PAGE_SIZE)
    : search.from;
  const entries = saved?.slice(from, from + PUBLIC_ROOM_PAGE_SIZE);
  const request = { ...search, from, ...(entries && { saved: entries }) };
  const key = JSON.stringify([
    from,
    search.roomType,
    search.query,
    entries?.map((room) => room.id),
  ]);
  return { key, request };
}

// One speculative read belongs to this screen. Selecting its target takes over
// the same request, including when a touch ends before the response arrives.
export function useRoomPage(
  load: LoadRoomPage,
  options: RoomPageRequest,
  visible: boolean,
  tab: string,
) {
  const { key, request } = roomPage(options);
  const list = JSON.stringify([tab, options.roomType, options.query]);
  const current = useRef(request);
  current.current = request;
  const intent = useRef<PageRead | null>(null);
  const active = useRef<PageRead | null>(null);
  const [page, setPage] = useState<LoadedPage | null>(null);

  const start = useCallback(
    (key: string, params: RoomPageRequest) => {
      const controller = new AbortController();
      return {
        key,
        controller,
        result: load(params, controller.signal),
        expires: Date.now() + intentMs,
      };
    },
    [load],
  );

  const prefetch = (target: RoomPageRequest) => {
    if (!visible || target.from < 0) return;
    const next = roomPage(target);
    if (next.key === key || next.request.saved?.length === 0) return;
    if (intent.current?.key === next.key && intent.current.expires > Date.now())
      return;
    intent.current?.controller.abort();
    intent.current = start(next.key, next.request);
  };

  const refresh = useCallback(async () => {
    if (!visible) return;
    active.current?.controller.abort();
    const warm = intent.current;
    intent.current = null;
    const reuse = warm?.key === key && warm.expires > Date.now();
    if (!reuse) warm?.controller.abort();
    const { from, saved } = current.current;
    const read = reuse ? warm : start(key, current.current);
    active.current = read;
    const result = await read.result;
    if (read.controller.signal.aborted) return;
    const details = new Map(result.rooms.map((room) => [room.id, room]));
    const rooms =
      saved?.map((room) => details.get(room.id) ?? room) ?? result.rooms;
    setPage({ ...result, rooms, key, list, from });
  }, [key, list, start, visible]);

  useLayoutEffect(() => {
    if (!visible) return;
    void refresh();
    const timer = current.current.saved?.length
      ? setInterval(refresh, refreshMs)
      : undefined;
    return () => {
      clearInterval(timer);
      active.current?.controller.abort();
    };
  }, [refresh, visible]);

  const cancel = useCallback(() => {
    active.current?.controller.abort();
    intent.current?.controller.abort();
    intent.current = null;
  }, []);
  useLayoutEffect(() => {
    if (visible) return cancel;
  }, [cancel, visible]);

  // Keep the current rows and pager in place while changing pages. A tab
  // or filter change must never display results from the previous list.
  const ready = page?.key === key;
  const paging = page?.list === list && page.from !== request.from;
  const result = ready || paging ? page : null;
  return [
    {
      rooms: result?.rooms ?? [],
      from: result?.from ?? request.from,
      total: options.saved?.length ?? result?.total ?? 0,
      loading: !ready,
      error: result?.error ?? '',
    },
    { prefetch, refresh, cancel },
  ] as const;
}
