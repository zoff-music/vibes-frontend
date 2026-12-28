import { classNames } from '@vibes/shared';
import type { ReactNode } from 'preact/compat';
import { PlusIcon } from '../icons';

interface AccordionProps {
  title: ReactNode;
  children: ReactNode;
  id?: string;
  open?: boolean;
  variant?: 'card' | 'row' | 'settings';
}

export function Accordion({
  title,
  children,
  id,
  open,
  variant = 'card',
}: AccordionProps) {
  return (
    <details
      {...(id && { id })}
      {...(open && { open: true })}
      className={classNames(
        'group/accordion border-theme scroll-mt-8 details-content:[content-visibility:visible]',
        variant === 'card' &&
          'bg-theme-surface open:border-secondary/40 overflow-clip rounded-2xl border [clip-path:inset(0_round_theme(borderRadius.2xl))]',
        variant === 'row' && 'border-b last:border-b-0',
      )}
    >
      <summary
        className={classNames(
          'text-theme hover:bg-theme focus-visible:ring-secondary flex cursor-pointer list-none items-center justify-between gap-4 focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset motion-safe:transition-colors [&::-webkit-details-marker]:hidden',
          variant === 'settings'
            ? 'min-h-12 px-4 py-2.5'
            : 'min-h-16 px-5 py-4 sm:px-6',
        )}
      >
        {title}
        <span
          aria-hidden="true"
          className="border-theme text-secondary flex size-8 shrink-0 items-center justify-center rounded-full border group-open/accordion:rotate-45 motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-out motion-reduce:transition-none"
        >
          <PlusIcon className="size-4" />
        </span>
      </summary>
      <div className="invisible grid grid-rows-[0fr] opacity-0 group-open/accordion:visible group-open/accordion:grid-rows-[1fr] group-open/accordion:opacity-100 motion-safe:transition-[grid-template-rows,opacity,visibility] motion-safe:duration-300 motion-safe:ease-out motion-reduce:transition-none">
        <div className="min-h-0 overflow-hidden">
          <div
            className={classNames(
              variant === 'settings' ? 'px-4 pb-3' : 'px-5 pb-5 sm:px-6',
            )}
          >
            {children}
          </div>
        </div>
      </div>
    </details>
  );
}
