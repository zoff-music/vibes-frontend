import { useURLLocation } from '@kasperrt/smolter/preact';
import { useLayoutEffect, useRef } from 'preact/hooks';

type List = 'home' | 'explore';

interface ListSize {
  key: string;
  viewport: number;
  height: number;
}

// Only remember dimensions. The room data itself is always read afresh.
const lastSize: Partial<Record<List, ListSize>> = {};

/** Keep Back/Forward scroll restoration inside the real list's scroll range
 * while the new response is pending, even without browser scroll anchoring. */
export function useRoomListRef(list: List, loading: boolean, visible = true) {
  const { key } = useURLLocation();
  const ref = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node || !visible) return;

    if (loading) {
      const size = lastSize[list];
      if (!size || size.key !== key || size.viewport !== window.innerWidth)
        return;
      node.style.height = `${size.height}px`;
      return () => node.style.removeProperty('height');
    }

    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(([entry]) => {
      const height = entry?.borderBoxSize?.[0]?.blockSize;
      if (height) lastSize[list] = { key, viewport: window.innerWidth, height };
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [key, list, loading, visible]);
  return ref;
}
