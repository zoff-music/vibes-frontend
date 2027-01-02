import { usePageVisibility } from '@vibes/shared';
import { savedRooms, useRoomLibraryStore } from '@vibes/shared/room-library';
import { useRequestSignal } from '@vibes/shared/use-request';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'preact/hooks';
import { type LibraryResult, readLibrary } from '../requests/library';
import { readLibrarySearch, savedLibraryPage } from '../utils/librarySearch';

export function useLibrary(url: string) {
  const search = useMemo(() => readLibrarySearch(url), [url]);
  const library = useRoomLibraryStore((state) => state.rooms);
  const saved = useMemo(
    () =>
      search.tab === 'discover'
        ? null
        : savedLibraryPage(search, savedRooms(library)),
    [search, library],
  );
  const visible = usePageVisibility();
  const [result, setResult] = useState<{ url: string; data: LibraryResult }>();
  const [cancel, start] = useRequestSignal();
  const timer = useRef<number | undefined>(undefined);
  const [pending, setPending] = useState(false);

  const refresh = useCallback(
    async function refresh() {
      if (!visible) return;
      window.clearTimeout(timer.current);
      const signal = start();
      setPending(true);
      const data = await readLibrary(search, saved, signal);
      if (signal.aborted) return;
      setResult({ url, data });
      setPending(false);
      // Only refresh activity on the visible page of a saved list.
      if (saved?.entries.length)
        timer.current = window.setTimeout(refresh, 60_000);
    },
    [visible, search, saved, url, start],
  );
  useEffect(() => {
    void refresh();
    return () => {
      cancel();
      window.clearTimeout(timer.current);
    };
  }, [refresh, cancel]);
  return {
    search,
    library,
    saved,
    pending,
    data: result?.url === url ? result.data : null,
    retry: refresh,
  };
}
