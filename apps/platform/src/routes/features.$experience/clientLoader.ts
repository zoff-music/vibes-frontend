import { redirect } from '@kasperrt/smolter/preact';

// The home page now covers music and watch, so old feature links land there.
export function clientLoader() {
  throw redirect('/', { status: 301 });
}
