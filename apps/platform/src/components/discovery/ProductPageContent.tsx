import { Accordion, ArrowRightIcon, LinkButton } from '@vibes/ui/web';
import type { ReactNode } from 'preact/compat';
import type { ProductPage } from '../../seo/productPages';
import { SitePage } from '../layout/SitePage';
import { TextLink } from '../layout/TextLink';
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
              <h1
                id="page-heading"
                className="font-pixel text-3xl leading-[1.08] tracking-tight normal-case sm:text-4xl lg:text-5xl"
              >
                {page.heading}
              </h1>
              <p className="text-theme-muted mt-4 max-w-lg text-base leading-relaxed sm:text-lg">
                {page.introduction}
              </p>
              {!actions && (
                <LinkButton
                  data-measure="primary"
                  to={watch ? '/rooms/create?type=watch' : '/rooms/create'}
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
            <div data-measure="preview" className="min-w-0 lg:col-span-3">
              {preview}
            </div>
          </div>
        </header>

        {downloads}

        <section
          id="how-it-works"
          data-measure="steps"
          aria-labelledby="guide-steps-heading"
          className="border-theme scroll-mt-16 border-t py-10 sm:py-14"
        >
          <h2
            id="guide-steps-heading"
            className="font-pixel mb-6 text-2xl leading-tight tracking-tight text-balance normal-case sm:text-3xl"
          >
            {page.stepsHeading ?? 'How it works'}
          </h2>
          <ol className="grid gap-4 sm:gap-5 md:grid-cols-3">
            {page.steps.map((section, index) => (
              <li
                key={section.title}
                className="border-theme bg-theme-surface flex flex-col items-start rounded-2xl border p-5 lg:p-6"
              >
                <span
                  aria-hidden="true"
                  className="font-pixel bg-secondary/10 dark:text-secondary mb-3 grid size-7 place-items-center rounded-lg text-sm text-cyan-800"
                >
                  {index + 1}
                </span>
                <h3 className="font-pixel text-xl leading-tight text-balance normal-case lg:text-2xl">
                  {section.title}
                </h3>
                <p className="text-theme-muted mt-3 text-sm leading-relaxed sm:text-base">
                  {section.body}
                </p>
                {section.guide && (
                  <p className="mt-auto pt-4 text-sm">
                    <TextLink to={section.guide.to}>
                      {section.guide.label}
                    </TextLink>
                  </p>
                )}
              </li>
            ))}
          </ol>
        </section>

        {children}

        <section
          data-measure="questions"
          aria-labelledby="guide-questions-heading"
          className="border-theme grid gap-8 border-t py-14 sm:py-18 lg:grid-cols-5 lg:gap-12"
        >
          <div className="lg:col-span-2">
            <p className="text-theme-muted mb-2 text-sm font-medium">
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
            {page.questions.map((section) => (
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
                  {section.guide && (
                    <>
                      {' '}
                      <TextLink to={section.guide.to}>
                        {section.guide.label}
                      </TextLink>
                    </>
                  )}
                </p>
              </Accordion>
            ))}
          </div>
        </section>
      </article>
      <ExploreZoff currentSlug={page.slug} />
    </SitePage>
  );
}
