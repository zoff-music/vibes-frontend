import { GuideLink } from '../discovery/FeatureSection';
import { ProductLinks } from '../seo/ProductLinks';

export function HomeFeatures() {
  return (
    <section
      id="features"
      aria-labelledby="features-heading"
      className="border-theme scroll-mt-16 border-t py-12 sm:py-20"
    >
      <h2
        id="features-heading"
        className="font-pixel text-2xl leading-tight tracking-tight text-balance normal-case sm:text-4xl"
      >
        Ways to use Zoff
      </h2>
      <p className="text-theme-muted mt-3 max-w-2xl leading-relaxed text-pretty sm:mt-4 sm:text-lg">
        Share a room link with friends to listen to music, watch videos or build
        a queue together.
      </p>
      <ProductLinks />
      <GuideLink to="/faq">Read the FAQ</GuideLink>
    </section>
  );
}
