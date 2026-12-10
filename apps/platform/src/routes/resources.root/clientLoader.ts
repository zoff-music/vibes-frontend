import type { ClientLoaderArgs } from '@kasperrt/smolter/preact';
import { isDesktopShell, loadClientRootData } from '../../root/clientRootData';
import type { loader } from '../../root/loader';

// Server-rendered documents revalidate through the server loader; the desktop
// shell has no server renderer and rebuilds root data in the browser.
export async function clientLoader({
  request,
  serverLoader,
}: ClientLoaderArgs<typeof loader>) {
  if (!isDesktopShell()) return serverLoader();
  return loadClientRootData(request.signal);
}
