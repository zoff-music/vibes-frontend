import { useLoaderData } from '@kasperrt/smolter/preact';
import { ProductPageContent } from '../../components/discovery/ProductPageContent';
import { ProductScreenshots } from '../../components/seo/ProductScreenshots';
import { page } from '../../seo/pages/apps';
import { DesktopDownloads } from './components/DesktopDownloads';
import { DownloadHero } from './components/DownloadHero';
import { RemotePreview } from './components/RemotePreview';
import { useDetectedSystem } from './hooks/useDetectedSystem';
import type { loader } from './loader';

export { clientLoader } from './clientLoader';
export { loader } from './loader';
export { meta } from './meta';

export default function Guide() {
  const data = useLoaderData<typeof loader>();
  const { system, appleSilicon } = useDetectedSystem(data.system);

  return (
    <ProductPageContent
      page={page}
      preview={<ProductScreenshots />}
      actions={
        <DownloadHero
          system={system}
          appleSilicon={appleSilicon}
          version={data.version}
        />
      }
      downloads={
        <DesktopDownloads
          system={system}
          appleSilicon={appleSilicon}
          version={data.version}
        />
      }
    >
      <RemotePreview showAppsLink={false} />
    </ProductPageContent>
  );
}

export { viewTransition } from '../../utils/viewTransition';
