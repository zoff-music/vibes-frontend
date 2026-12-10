import { redirect } from '@kasperrt/smolter/preact';

// Device settings for the retired feature pages open over the home page.
export function loader() {
  throw redirect('/settings/device', 301);
}
