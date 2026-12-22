import { NavLink, useURLLocation } from '@kasperrt/smolter/preact';
import { SiteFooter as SharedSiteFooter, siteFooterLinks } from '@vibes/ui/web';
import { isRemotePath } from '../../utils/platformPaths';
import { routePrefetch } from '../../utils/routePrefetch';
import { followSiteLink } from '../../utils/siteNavigation';

const links = [
  ...siteFooterLinks.slice(0, 3),
  { href: '/faq', label: 'FAQ' },
  ...siteFooterLinks.slice(3),
];

export function SiteFooter() {
  const remote = isRemotePath(useURLLocation().pathname);
  return (
    <SharedSiteFooter
      links={links}
      renderLocalLink={(link, className) => {
        if (link.href.startsWith('/api/'))
          return (
            <a href={link.href} className={className}>
              {link.label}
            </a>
          );

        return (
          <NavLink
            to={link.href}
            prefetch={
              !remote && link.href === '/faq' ? routePrefetch() : 'intent'
            }
            onClick={followSiteLink}
            className={className}
          >
            {link.label}
          </NavLink>
        );
      }}
    />
  );
}
