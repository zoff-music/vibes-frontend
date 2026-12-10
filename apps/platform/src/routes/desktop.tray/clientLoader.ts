import { redirect } from '@kasperrt/smolter/preact';

// The desktop shell renders the tray popover without a server.
export function clientLoader() {
  if (!/ZoffTray/.test(navigator.userAgent)) throw redirect('/');

  return null;
}
