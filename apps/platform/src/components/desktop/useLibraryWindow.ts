import { useLayoutEffect, useRef, useState } from 'preact/compat';
import { isDesktopShell } from '../../root/clientRootData';
import { libraryWindow } from './rowWindow';

// h-14 rows with a 0.125rem gap. The list scrolls with the document,
// below the toolbar and the (optional, responsive) Live Now cards.
export const libraryRowRem = 3.625;

export function useLibraryWindow(total: number) {
  const list = useRef<HTMLUListElement>(null);
  // The list reserves its full height. Measure before first paint so rows
  // outside that first window never issue thumbnail or playback requests.
  const [range, setRange] = useState(() => ({
    start: 0,
    end: isDesktopShell() ? 0 : 18,
  }));

  useLayoutEffect(() => {
    const element = list.current;
    if (!element || !total) return;

    let offset = 0;
    let rowHeight = 0;
    const update = () => {
      const top = window.scrollY - offset;
      const height = window.innerHeight;
      setRange((prev) => libraryWindow(top, height, rowHeight, total, prev));
    };
    const measure = () => {
      offset = element.getBoundingClientRect().top + window.scrollY;
      rowHeight =
        libraryRowRem *
        Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
      update();
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    const main = element.closest('main');
    if (main) observer.observe(main);
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', measure);
    };
  }, [total]);

  return { list, range };
}
