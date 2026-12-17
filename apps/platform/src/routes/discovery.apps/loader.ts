import type { LoaderFunctionArgs } from '@kasperrt/smolter/preact';
import { getDesktopRelease } from '@vibes/api';
import { detectSystem } from '@vibes/shared/system';
import { publishedDesktopRelease } from './utils/publishedRelease';

export async function loader({ request }: LoaderFunctionArgs) {
  return {
    system: detectSystem(
      request.headers.get('user-agent') ?? '',
      request.headers.get('sec-ch-ua-platform') ?? '',
    ),
    release: await publishedDesktopRelease(getDesktopRelease),
  };
}
