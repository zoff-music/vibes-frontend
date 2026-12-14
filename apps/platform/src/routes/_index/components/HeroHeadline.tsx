import { classNames } from '@vibes/shared';
import { useEffect, useRef } from 'preact/compat';
import { useHeroShowcaseStore } from '../../../stores/heroShowcaseStore';
import { HEADLINE_PHRASES, useHeadlineCycle } from '../hooks/useHeadlineCycle';

interface HeroHeadlineProps {
  watch: boolean;
  switching: boolean;
  paused?: boolean;
}

/** The home hero title, typing between "Listen to music" and "Watch videos". */
export function HeroHeadline({
  watch,
  switching,
  paused = false,
}: HeroHeadlineProps) {
  const { text, index, typing } = useHeadlineCycle(watch, paused);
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
      className="font-pixel w-full text-[clamp(2rem,11.4vw,3.125rem)] leading-[1.02] tracking-[-0.037em] text-[#2a153c] normal-case sm:text-[clamp(2.5rem,5.8vw,5rem)] dark:text-[#fbf6ff]"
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
                paused && 'hidden',
              )}
            />
          </span>
        </span>
      </span>{' '}
      <span
        className={classNames(
          'block transition-colors duration-500',
          watchShown
            ? 'text-[#005e78] dark:text-secondary'
            : 'text-[#aa005b] dark:text-[#ff69ae]',
        )}
      >
        together.
      </span>
    </h1>
  );
}
