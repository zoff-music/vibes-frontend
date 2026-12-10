import { redirect } from '@kasperrt/smolter/preact';

// The home page now covers music and watch, so old feature links land there.
export function loader() {
  throw redirect('/', 301);
}
