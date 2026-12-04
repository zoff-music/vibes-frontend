import { useEffect, useRef, useState } from 'preact/compat';

export function useQueueWindow(hasItems: boolean, pageVisible: boolean) {
  const ref = useRef<HTMLOListElement>(null);
  const [range, setRange] = useState({ start: 0, end: 12 });

  useEffect(() => {
    const list = ref.current;
    if (!hasItems || !pageVisible || !list) return;

    // All rows reserve the same pitch before and after their controls mount.
    // Work in groups to avoid rerendering the list for every row scrolled.
    const update = () => {
      const row = list.firstElementChild;
      if (!(row instanceof HTMLElement)) return;
      const pitch = Number.parseFloat(getComputedStyle(row).height);
      if (!pitch) return;
      let parent = list.parentElement;
      while (parent && parent !== document.body) {
        if (/(auto|scroll)/.test(getComputedStyle(parent).overflowY)) break;
        parent = parent.parentElement;
      }
      const bounds = parent?.getBoundingClientRect();
      const top = list.getBoundingClientRect().top;
      const buffer = 600;
      const groupSize = 12;
      const groupHeight = pitch * groupSize;
      const viewTop = Math.max(0, bounds?.top ?? 0);
      const viewBottom = Math.min(
        window.innerHeight,
        bounds?.bottom ?? window.innerHeight,
      );
      const start =
        groupSize * Math.floor((viewTop - buffer - top) / groupHeight);
      const end =
        groupSize * Math.ceil((viewBottom + buffer - top) / groupHeight);
      setRange((previous) =>
        previous.start === start && previous.end === end
          ? previous
          : { start, end },
      );
    };
    update();
    const resize = new ResizeObserver(update);
    resize.observe(list);
    if (list.parentElement) resize.observe(list.parentElement);
    document.addEventListener('scroll', update, {
      capture: true,
      passive: true,
    });
    window.addEventListener('resize', update);
    return () => {
      resize.disconnect();
      document.removeEventListener('scroll', update, true);
      window.removeEventListener('resize', update);
    };
  }, [hasItems, pageVisible]);

  return { ref, range };
}
