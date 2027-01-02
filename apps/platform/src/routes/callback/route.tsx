import { useSearchParams } from '@kasperrt/smolter/preact';
import { browserDebugLog } from '@vibes/shared';
import { useEffect } from 'preact/compat';

export default function Callback() {
  const [searchParams] = useSearchParams();

  useEffect(() => {
    const provider = searchParams.get('provider');
    const status = searchParams.get('status');

    if (window.opener && status === 'success' && provider) {
      browserDebugLog(
        '[Callback] Sending oauth-success for provider:',
        provider,
      );
      window.opener.postMessage(
        { type: 'oauth-success', provider },
        window.location.origin,
      );
      window.close();
    } else {
      console.warn('[Callback] Missing parameters or opener', {
        opener: !!window.opener,
        status,
        provider,
      });
    }
  }, [searchParams]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-950 p-4 text-white">
      <h1 className="mb-2 text-2xl font-bold">Authentication Successful</h1>
      <p className="text-slate-400">You can close this window now.</p>
    </div>
  );
}

export { viewTransition } from '../../utils/viewTransition';
export { clientLoader } from './clientLoader';
export { loader } from './loader';
export { meta } from './meta';
