import { classNames } from '@vibes/shared';
import type { ReactNode } from 'preact/compat';
import { SkipLink } from './SkipLink';

interface SiteLayoutProps {
  children: ReactNode;
  header?: ReactNode;
  contentClassName?: string;
  footer: ReactNode;
}

export function SiteLayout({
  children,
  header,
  footer,
  contentClassName,
}: SiteLayoutProps) {
  return (
    <div className="site-layout relative flex min-h-dvh flex-col">
      <SkipLink href="#page-content" />
      {header}
      <div
        id="page-content"
        tabIndex={-1}
        className={classNames(
          'min-w-0 flex-1 [view-transition-name:page-content] focus:outline-none',
          contentClassName,
        )}
      >
        {children}
      </div>
      {footer}
    </div>
  );
}
