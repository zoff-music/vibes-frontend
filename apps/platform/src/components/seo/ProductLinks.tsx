import { Link } from '@kasperrt/smolter/preact';
import { classNames } from '@vibes/shared';
import { ArrowRightIcon, CheckIcon } from '@vibes/ui/web';
import { guideNavigation } from '../../seo/productNavigation';

interface ProductLinksProps {
  currentSlug?: string;
}

export function ProductLinks({ currentSlug }: ProductLinksProps) {
  return (
    <nav aria-label="Zoff guides" className="grid gap-3 sm:grid-cols-2">
      {guideNavigation.map((page) => (
        <Link
          key={page.slug}
          to={`/discovery/${page.slug}`}
          prefetch="intent"
          {...(currentSlug === page.slug && { 'aria-current': 'page' })}
          className={classNames(
            'group flex min-h-20 cursor-pointer items-center justify-between gap-4 rounded-2xl border bg-theme-surface p-4 text-theme transition-all duration-150 hover:-translate-y-0.5 hover:border-theme-strong hover:bg-theme-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary motion-reduce:transform-none',
            currentSlug === page.slug
              ? 'border-secondary/60 ring-1 ring-secondary/20'
              : 'border-theme',
          )}
        >
          <span>
            <span className="font-pixel block text-sm normal-case">
              {page.label}
            </span>
            <span className="text-theme-muted mt-1 block text-xs">
              {page.caption}
            </span>
          </span>
          {currentSlug === page.slug && (
            <CheckIcon
              aria-hidden="true"
              className="text-secondary h-4 w-4 shrink-0"
            />
          )}
          {currentSlug !== page.slug && (
            <ArrowRightIcon
              aria-hidden="true"
              className="text-theme-subtle group-hover:text-theme h-4 w-4 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5 motion-reduce:transition-none"
            />
          )}
        </Link>
      ))}
    </nav>
  );
}
