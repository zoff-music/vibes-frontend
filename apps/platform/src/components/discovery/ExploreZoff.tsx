import { ProductLinks } from '../seo/ProductLinks';

interface ExploreZoffProps {
  currentSlug?: string;
}

export function ExploreZoff({ currentSlug }: ExploreZoffProps) {
  return (
    <section
      id="explore-zoff"
      aria-labelledby="explore-zoff-heading"
      className="border-theme scroll-mt-16 border-t py-14 sm:py-18"
    >
      <p className="text-theme-muted mb-2 text-sm font-medium">
        Explore guides
      </p>
      <h2
        id="explore-zoff-heading"
        className="font-pixel text-3xl tracking-tight normal-case sm:text-4xl"
      >
        More ways to use Zoff
      </h2>
      <p className="text-theme-muted mt-3 mb-8 max-w-2xl leading-relaxed">
        Guides to free music and watch rooms: listening and watching in sync,
        the shared queue, watch parties, room settings and apps.
      </p>
      <ProductLinks {...(currentSlug && { currentSlug })} />
    </section>
  );
}
