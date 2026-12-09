import type { LoaderFunctionArgs } from '@kasperrt/smolter/preact';
import { detectSystem } from '@vibes/shared/system';
import { publishedDesktopVersion } from './utils/publishedVersion';

export async function loader({ request }: LoaderFunctionArgs) {
  return {
    system: detectSystem(
      request.headers.get('user-agent') ?? '',
      request.headers.get('sec-ch-ua-platform') ?? '',
    ),
    version: await publishedDesktopVersion(),
  };
}
