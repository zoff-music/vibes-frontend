import { classNames } from '@vibes/shared';
import type { ReactNode } from 'preact/compat';

interface SitePageProps {
  children: ReactNode;
  landing?: boolean;
}

export function SitePage({ children, landing = false }: SitePageProps) {
  return (
    <main
      className={classNames(
        'product-content text-theme relative z-10 mx-auto w-full pb-4',
        landing
          ? 'night-home grid grid-cols-[minmax(0,1fr)]'
          : 'max-w-7xl px-3 sm:px-5',
      )}
    >
      {children}
    </main>
  );
}
