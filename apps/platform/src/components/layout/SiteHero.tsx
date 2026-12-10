import { classNames } from '@vibes/shared';
import type { ReactNode } from 'preact/compat';

interface SiteHeroProps {
  id: string;
  title: ReactNode;
  description: ReactNode;
  eyebrow?: ReactNode;
  children?: ReactNode;
  aside?: ReactNode;
  footer?: ReactNode;
  layout?: 'split' | 'centered';
  prominent?: boolean;
  className?: string;
}

export function SiteHero({
  id,
  title,
  description,
  eyebrow,
  children,
  aside,
  footer,
  layout = 'split',
  prominent = false,
  className,
}: SiteHeroProps) {
  const centered = layout === 'centered';

  return (
    <section
      aria-labelledby={id}
      className={classNames(
        'site-hero border-theme bg-theme-surface relative overflow-hidden rounded-3xl border shadow-sm',
        className,
      )}
    >
      <div
        aria-hidden="true"
        className="via-primary/40 pointer-events-none absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent to-transparent"
      />
      <div
        className={classNames(
          'grid items-center',
          centered &&
            'gap-6 px-6 pt-10 pb-6 sm:px-10 sm:pt-12 md:justify-items-center lg:px-12',
          !centered && 'gap-7 p-6 sm:gap-8 sm:p-8 lg:gap-12 lg:p-10',
          !centered && Boolean(aside) && 'md:grid-cols-2',
        )}
      >
        <div
          className={classNames(
            'min-w-0',
            centered && 'md:mx-auto md:w-full md:text-center',
          )}
        >
          {eyebrow && (
            <p className="font-pixel text-2xs tracking-label dark:text-primary mb-3 text-pink-700">
              {eyebrow}
            </p>
          )}
          <h1
            id={id}
            className={classNames(
              'font-pixel text-3xl text-theme normal-case leading-tight tracking-tight',
              prominent ? 'sm:text-5xl lg:text-6xl' : 'sm:text-4xl lg:text-5xl',
            )}
          >
            {title}
          </h1>
          <p
            className={classNames(
              'mt-4 max-w-xl text-base text-theme-muted leading-relaxed sm:text-lg',
              centered && 'md:mx-auto',
            )}
          >
            {description}
          </p>
          {children}
        </div>
        {aside && (
          <div
            className={classNames(
              'min-w-0',
              centered && 'md:mx-auto md:w-full md:max-w-2xl',
              !centered &&
                'border-theme border-t pt-6 md:border-t-0 md:border-l md:pt-0 md:pl-8 lg:pl-12',
            )}
          >
            {aside}
          </div>
        )}
      </div>
      {footer && (
        <div
          className={classNames(
            'flex flex-wrap items-center gap-x-6 gap-y-2 px-6 sm:px-10 lg:px-12',
            centered && 'justify-center pb-8 sm:pb-10',
            !centered && 'justify-between border-theme border-t py-3.5',
          )}
        >
          {footer}
        </div>
      )}
    </section>
  );
}
