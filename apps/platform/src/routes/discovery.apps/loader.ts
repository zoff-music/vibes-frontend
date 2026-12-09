import type { LoaderFunctionArgs } from '@kasperrt/smolter/preact';
import { detectSystem } from '../../utils/system';

export function loader({ request }: LoaderFunctionArgs) {
  return {
    system: detectSystem(
      request.headers.get('user-agent') ?? '',
      request.headers.get('sec-ch-ua-platform') ?? '',
    ),
  };
}
