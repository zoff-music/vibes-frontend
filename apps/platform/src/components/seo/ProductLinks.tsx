import { Link } from '@kasperrt/smolter/preact';
import { ArrowRightIcon } from '@vibes/ui/web';
import { guideNavigation } from '../../seo/productNavigation';
import { routePrefetch } from '../../utils/routePrefetch';

interface ProductLinksProps {
  currentSlug?: string;
}

export function ProductLinks({ currentSlug }: ProductLinksProps) {
  const prefetch = routePrefetch();
  // The homepage already links to Apps in its header. On a guide, leave
  // out that guide instead so every card leads somewhere new.
  const guides = guideNavigation
    .filter((page) => page.slug !== (currentSlug ?? 'apps'))
    .slice(0, 6);

  return (
    <nav
      aria-label="Zoff guides"
      className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
    >
      {guides.map((page) => (
        <Link
          key={page.slug}
          to={`/discovery/${page.slug}`}
          prefetch={prefetch}
          className="group border-theme bg-theme-surface text-theme hover:border-theme-strong hover:bg-theme-elevated focus-visible:ring-secondary flex flex-col rounded-2xl border p-5 transition-colors duration-150 focus-visible:ring-2 focus-visible:outline-none"
        >
          <h3 className="font-pixel flex items-center justify-between gap-3 text-base tracking-normal normal-case">
            {page.label}
            <ArrowRightIcon
              aria-hidden="true"
              className="text-theme-subtle group-hover:text-theme size-4 shrink-0 motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5"
            />
          </h3>
          <p className="text-theme-muted mt-2 text-sm leading-relaxed">
            {page.caption}
          </p>
        </Link>
      ))}
    </nav>
  );
}
