import type { ReactNode } from 'preact/compat';

interface SitePageProps {
  children: ReactNode;
}

export function SitePage({ children }: SitePageProps) {
  return (
    <main className="product-content text-theme relative z-10 mx-auto w-full max-w-7xl px-3 pb-4 sm:px-5">
      {children}
    </main>
  );
}
