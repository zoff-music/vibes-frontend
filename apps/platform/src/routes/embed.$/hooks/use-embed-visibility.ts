import { usePageVisibility } from '@vibes/shared';
import { useEffect, useState } from 'preact/compat';

// A host can eagerly create an iframe far below the fold. Page visibility
// alone only tells us whether the containing tab is in the foreground.
export function useEmbedVisibility() {
  const pageVisible = usePageVisibility();
  const [inView, setInView] = useState(
    () =>
      typeof window === 'undefined' ||
      window.self === window.top ||
      typeof IntersectionObserver === 'undefined',
  );
  useEffect(() => {
    if (
      window.self === window.top ||
      typeof IntersectionObserver === 'undefined'
    )
      return;
    let timer: number | undefined;
    const observer = new IntersectionObserver(([entry]) => {
      window.clearTimeout(timer);
      if (entry?.isIntersecting) setInView(true);
      // Don't churn connections when the user briefly scrolls past the frame.
      else timer = window.setTimeout(() => setInView(false), 3000);
    });
    observer.observe(document.documentElement);
    return () => {
      observer.disconnect();
      window.clearTimeout(timer);
    };
  }, []);
  return pageVisible && inView;
}
