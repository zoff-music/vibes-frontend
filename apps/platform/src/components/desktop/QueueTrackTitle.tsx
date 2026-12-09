import { useEffect, useRef } from 'preact/compat';

const hoverDelayMs = 700;
const startPauseMs = 2000;
const pixelsPerSecond = 30;

function scrollTitle(text: HTMLElement, repeat: Element) {
  const distance =
    repeat.getBoundingClientRect().left - text.getBoundingClientRect().left;
  const travelMs = (distance / pixelsPerSecond) * 1000;
  const cycleMs = travelMs + startPauseMs;
  const start = 'translateX(0)';
  const end = `translateX(-${distance}px)`;
  return text.animate(
    [
      { transform: start, offset: 0 },
      { transform: end, offset: travelMs / cycleMs },
      { transform: end, offset: 1 },
    ],
    { duration: cycleMs, easing: 'linear', iterations: Infinity },
  );
}

interface QueueTrackTitleProps {
  title: string;
  active: boolean;
}

export function QueueTrackTitle({ title, active }: QueueTrackTitleProps) {
  const textRef = useRef<HTMLSpanElement>(null);
  const repeatRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const text = textRef.current;
    const viewport = text?.parentElement;
    const repeat = repeatRef.current;
    if (!title || !active || !text || !viewport || !repeat) return;

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let timer: number;
    let animation: Animation | undefined;
    const reset = () => {
      window.clearTimeout(timer);
      animation?.cancel();
      delete text.dataset.scrolling;
    };
    const measure = () => {
      reset();
      if (motion.matches || text.scrollWidth <= viewport.clientWidth) return;
      timer = window.setTimeout(() => {
        text.dataset.scrolling = '';
        animation = scrollTitle(text, repeat);
      }, hoverDelayMs);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(viewport);
    motion.addEventListener('change', measure);
    document.fonts.addEventListener('loadingdone', measure);
    return () => {
      observer.disconnect();
      motion.removeEventListener('change', measure);
      document.fonts.removeEventListener('loadingdone', measure);
      reset();
    };
  }, [active, title]);

  return (
    <p className="text-theme text-ui overflow-hidden leading-tight">
      <span
        ref={textRef}
        className="group/marquee relative block truncate data-scrolling:w-max data-scrolling:overflow-visible"
      >
        {title}
        {active && (
          <span
            ref={repeatRef}
            aria-hidden="true"
            className="absolute top-0 left-full ml-4 hidden group-data-scrolling/marquee:block"
          >
            {title}
          </span>
        )}
      </span>
    </p>
  );
}
