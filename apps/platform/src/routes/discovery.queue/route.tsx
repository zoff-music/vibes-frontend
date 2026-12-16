import { GenerationGuide } from '../../components/discovery/GenerationGuide';
import { PartyScreenGuide } from '../../components/discovery/PartyScreenGuide';
import { ProductPageContent } from '../../components/discovery/ProductPageContent';
import { PlaylistImportDemo } from '../../components/seo/PlaylistImportDemo';
import { page } from '../../seo/pages/queue';

export { meta } from './meta';

export default function Guide() {
  return (
    <ProductPageContent page={page} preview={<PlaylistImportDemo />}>
      <PartyScreenGuide />
      <GenerationGuide reverse />
    </ProductPageContent>
  );
}

export { viewTransition } from '../../utils/viewTransition';
