import { classNames } from '@vibes/shared';
import { Accordion, ArrowRightIcon, LinkButton } from '@vibes/ui/web';
import type { ReactNode } from 'preact/compat';
import type { ProductPage } from '../../seo/productPages';
import { SitePage } from '../layout/SitePage';
import { ExploreZoff } from './ExploreZoff';
import { GuideLink } from './FeatureSection';

interface ProductPageContentProps {
  page: ProductPage;
  preview: ReactNode;
  children?: ReactNode;
  watch?: boolean;
  downloads?: ReactNode;
  /** Replaces the default call to action, e.g. OS-aware downloads. */
  actions?: ReactNode;
}

// The shared layout for every Music and Watch guide: what it is, how it
// works, a closer look, common questions, and the rest of Zoff.
export function ProductPageContent({
  page,
  preview,
  children,
  watch = false,
  downloads,
  actions,
}: ProductPageContentProps) {
  return (
    <SitePage>
      <article aria-labelledby="page-heading">
        <header className="pt-8 pb-12 sm:pt-12 sm:pb-16">
          <div className="grid items-center gap-10 lg:grid-cols-5 lg:gap-12">
            <div className="min-w-0 lg:col-span-2">
              <p className="border-theme bg-theme-surface text-theme-muted inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium">
                <span
                  aria-hidden="true"
                  className={classNames(
                    'size-1.5 rounded-full',
                    watch ? 'bg-secondary' : 'bg-primary',
                  )}
                />
                {watch ? 'Watch guide' : 'Music guide'}
              </p>
              <h1
                id="page-heading"
                className="font-pixel mt-4 text-3xl leading-[1.08] tracking-tight normal-case sm:text-4xl lg:text-5xl"
              >
                {page.heading}
              </h1>
              <p className="text-theme-muted mt-4 max-w-lg text-base leading-relaxed sm:text-lg">
                {page.introduction}
              </p>
              {!actions && (
                <LinkButton
                  to={watch ? '/features/watch' : '/rooms/create'}
                  prefetch="intent"
                  variant="primary"
                  size="large"
                  className="mt-6 gap-2.5"
                >
                  {page.actionLabel}
                  <ArrowRightIcon
                    aria-hidden="true"
                    className="size-4 shrink-0"
                  />
                </LinkButton>
              )}
              {actions}
              <p className="text-theme-subtle mt-3 text-xs">
                Always free · No account needed
              </p>
            </div>
            <div className="min-w-0 lg:col-span-3">{preview}</div>
          </div>
        </header>

        {downloads}

        <section
          aria-label="How it works"
          className="border-theme grid gap-4 border-t py-10 sm:grid-cols-2 sm:gap-5 sm:py-14"
        >
          {page.sections.slice(0, 2).map((section) => (
            <div
              key={section.title}
              className="border-theme bg-theme-surface rounded-2xl border p-6"
            >
              <h2 className="font-pixel text-xl leading-tight normal-case sm:text-2xl">
                {section.title}
              </h2>
              <p className="text-theme-muted mt-3 text-sm leading-relaxed sm:text-base">
                {section.body}
              </p>
            </div>
          ))}
        </section>

        {children}

        <section
          aria-labelledby="guide-questions-heading"
          className="border-theme grid gap-8 border-t py-14 sm:py-18 lg:grid-cols-5 lg:gap-12"
        >
          <div className="lg:col-span-2">
            <p className="text-theme-muted mb-2 text-xs font-semibold tracking-wider uppercase">
              Questions
            </p>
            <h2
              id="guide-questions-heading"
              className="font-pixel text-3xl tracking-tight normal-case sm:text-4xl"
            >
              Common questions
            </h2>
            <GuideLink to="/faq">All questions</GuideLink>
          </div>
          <div className="border-theme bg-theme-surface min-w-0 overflow-hidden rounded-2xl border lg:col-span-3">
            {page.sections.slice(2).map((section) => (
              <Accordion
                key={section.title}
                variant="row"
                title={
                  <h3 className="text-theme font-sans text-sm font-medium tracking-normal normal-case">
                    {section.title}
                  </h3>
                }
              >
                <p className="text-theme-muted max-w-3xl text-sm leading-relaxed">
                  {section.body}
                </p>
              </Accordion>
            ))}
          </div>
        </section>
      </article>
      <ExploreZoff watch={watch} currentSlug={page.slug} />
    </SitePage>
  );
}
