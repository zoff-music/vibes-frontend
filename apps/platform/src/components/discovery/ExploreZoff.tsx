import { ProductLinks } from '../seo/ProductLinks';

interface ExploreZoffProps {
  currentSlug: string;
}

export function ExploreZoff({ currentSlug }: ExploreZoffProps) {
  return (
    <section
      id="explore-zoff"
      data-measure="guides"
      aria-labelledby="explore-zoff-heading"
      className="border-theme scroll-mt-16 border-t py-14 sm:py-18"
    >
      <h2
        id="explore-zoff-heading"
        className="font-pixel text-2xl leading-tight tracking-tight text-balance normal-case sm:text-4xl"
      >
        More ways to use Zoff
      </h2>
      <ProductLinks currentSlug={currentSlug} />
    </section>
  );
}
