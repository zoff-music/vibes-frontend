import { type LoaderFunctionArgs, redirect } from '@kasperrt/smolter/preact';

// The desktop app's tray popover; it has no web counterpart.
export function loader({ request }: LoaderFunctionArgs) {
  if (!/ZoffTray/.test(request.headers.get('user-agent') ?? '')) {
    throw redirect('/');
  }

  return null;
}
