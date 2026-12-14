import { GenerationGuide } from '../../components/discovery/GenerationGuide';
import { ProductPageContent } from '../../components/discovery/ProductPageContent';
import { LiveRoomDemo } from '../../components/seo/LiveRoomDemo';
import { page } from '../../seo/pages/videos';

export { meta } from './meta';

export default function Guide() {
  return (
    <ProductPageContent
      watch
      page={page}
      preview={
        <section aria-labelledby="queue-preview-heading">
          <h2 className="sr-only" id="queue-preview-heading">
            Video queue preview
          </h2>
          <LiveRoomDemo watch variant="queue" />
        </section>
      }
    >
      <GenerationGuide watch />
    </ProductPageContent>
  );
}

export { viewTransition } from '../../utils/viewTransition';
