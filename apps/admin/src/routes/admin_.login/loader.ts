import { type LoaderFunctionArgs, redirect } from '@kasperrt/smolter/preact';
import { loader as loadSession } from '../../utils/admin-session/loader';

export async function loader(args: LoaderFunctionArgs) {
  const { session } = await loadSession(args);
  if (session.authorized && session.user) return redirect('/admin/overview');
  return null;
}
