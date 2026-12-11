import { classNames } from '@vibes/shared';
import { useEffect, useRef } from 'preact/compat';
import { useHeroShowcaseStore } from '../../../stores/heroShowcaseStore';
import { HEADLINE_PHRASES, useHeadlineCycle } from '../hooks/useHeadlineCycle';

interface HeroHeadlineProps {
  watch: boolean;
  switching: boolean;
  className?: string;
}

/** The home hero title, typing between "Listen to music" and "Watch videos". */
export function HeroHeadline({
  watch,
  switching,
  className,
}: HeroHeadlineProps) {
  const { text, index, typing } = useHeadlineCycle(watch);
  const remainingText = HEADLINE_PHRASES[index].slice(text.length);
  const watchShown = index === 1;
  const show = useHeroShowcaseStore((state) => state.show);
  const cycled = useRef(false);

  // Tint the page glow and copy once the phrase first changes, so the load
  // itself never replays a swap; hand the page back to the route on leave.
  useEffect(() => {
    if (!cycled.current) {
      cycled.current = true;
      return;
    }
    show(watchShown ? 'WATCH' : 'MUSIC');
  }, [show, watchShown]);
  useEffect(() => () => show(null), [show]);

  return (
    <h1
      id="home-heading"
      aria-label="Listen to music and watch videos together."
      className={classNames(
        'font-pixel text-theme w-full text-4xl leading-[1.08] tracking-tight normal-case sm:text-5xl lg:text-[3.5rem]',
        className,
      )}
    >
      {/* Reserve the longest phrase so typing never moves the layout. */}
      <span
        data-sizer={HEADLINE_PHRASES[0]}
        className="grid before:invisible before:col-start-1 before:row-start-1 before:content-[attr(data-sizer)]"
      >
        <span
          className={classNames(
            'col-start-1 row-start-1 self-end',
            switching && 'experience-swap',
          )}
        >
          <span className="relative">
            {text}
            {/* Keep the heading complete between keystrokes without moving the caret. */}
            {remainingText && <span className="sr-only">{remainingText}</span>}
            <span
              aria-hidden="true"
              className={classNames(
                'absolute top-[0.12em] left-full ml-[0.08em] h-[0.85em] w-[0.08em] transition-colors duration-500 motion-reduce:hidden',
                watchShown
                  ? 'dark:bg-secondary bg-cyan-700'
                  : 'dark:bg-primary bg-pink-700',
                !typing && 'headline-caret',
              )}
            />
          </span>
        </span>
      </span>{' '}
      <span
        className={classNames(
          'block transition-colors duration-500',
          watchShown
            ? 'dark:text-secondary text-cyan-700'
            : 'dark:text-primary text-pink-700',
        )}
      >
        together.
      </span>
    </h1>
  );
}
