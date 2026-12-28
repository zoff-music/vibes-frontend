import type { ReactNode } from 'preact/compat';
import { issueReportLink } from '../../shared/issueReport';

export interface SiteFooterLink {
  href: string;
  label: string;
  external?: boolean;
}

interface SiteFooterProps {
  renderLocalLink?: (link: SiteFooterLink, className: string) => ReactNode;
  links?: SiteFooterLink[];
}

export function SiteFooter({
  renderLocalLink,
  links = siteFooterLinks,
}: SiteFooterProps) {
  return (
    <footer className="site-footer border-theme relative z-10 mx-auto mt-12 w-full max-w-7xl shrink-0 border-t px-3 py-6 [view-transition-name:site-footer] sm:px-5">
      <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
        <p className="text-theme-subtle text-xs">
          Zoff · Shared music &amp; watch rooms
        </p>
        <nav
          aria-label="Site links"
          className="flex flex-wrap items-center justify-center gap-1"
        >
          {links.map((link) => {
            if (renderLocalLink && link.href.startsWith('/')) {
              return (
                <span key={link.href}>
                  {renderLocalLink(link, footerLinkClassName)}
                </span>
              );
            }

            return (
              <a
                key={link.href}
                className={footerLinkClassName}
                href={link.href}
                {...(link.external
                  ? { rel: 'noreferrer', target: '_blank' }
                  : {})}
              >
                {link.label}
              </a>
            );
          })}
        </nav>
      </div>
    </footer>
  );
}

export const siteFooterLinks: SiteFooterLink[] = [
  { ...issueReportLink, external: true },
  { href: 'https://x.com/zoffmusic', label: 'X', external: true },
  { href: '/api/swagger/index.html', label: 'API docs' },
  { href: 'https://status.zoff.me/', label: 'Status', external: true },
  { href: '/security', label: 'Security' },
  { href: '/privacy-policy', label: 'Privacy' },
  { href: '/terms-of-service', label: 'Terms' },
];

const footerLinkClassName =
  'inline-flex min-h-9 shrink-0 cursor-pointer items-center justify-center whitespace-nowrap rounded-full px-3 text-xs text-theme-muted transition-colors hover:bg-theme-surface hover:text-theme focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary aria-[current=page]:text-theme';
