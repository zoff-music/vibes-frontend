import { safeWrap } from '../wrap';

const FIRST_CONTENTFUL_PAINT = 'first-contentful-paint';
// A hidden tab may never paint, and an unrelated resource can delay window.load.
const FIRST_PAINT_FALLBACK_MS = 3000;

let firstPaint: Promise<void> | null = null;

/**
 * Give the initial document time to paint and load before starting players and streams.
 * Release all callers after three seconds even if either signal is still pending.
 */
export function afterFirstPaint(): Promise<void> {
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    return Promise.resolve();
  }

  firstPaint ??= new Promise<void>((resolve) => {
    let settled = false;
    let observer: PerformanceObserver | null = null;
    const settle = () => {
      if (settled) return;
      settled = true;
      observer?.disconnect();
      window.removeEventListener('load', settle);
      window.clearTimeout(fallback);
      resolve();
    };
    const fallback = window.setTimeout(settle, FIRST_PAINT_FALLBACK_MS);
    const afterPaint = () => {
      if (document.readyState === 'complete') {
        settle();
        return;
      }
      window.addEventListener('load', settle, { once: true });
    };

    if (
      performance.getEntriesByName?.(FIRST_CONTENTFUL_PAINT).length > 0 ||
      typeof PerformanceObserver === 'undefined' ||
      !PerformanceObserver.supportedEntryTypes?.includes('paint')
    ) {
      afterPaint();

      return;
    }

    const [error, created] = safeWrap(() => {
      const paintObserver = new PerformanceObserver((list) => {
        if (list.getEntriesByName(FIRST_CONTENTFUL_PAINT).length > 0)
          afterPaint();
      });
      paintObserver.observe({ type: 'paint', buffered: true });

      return paintObserver;
    });

    if (error || !created) {
      afterPaint();

      return;
    }

    observer = created;
  });

  return firstPaint;
}
