import { useRouteError } from '@kasperrt/smolter/preact';
import { RemoteErrorView } from '../../components/remote/RemoteErrorView';
import { getPublicRouteErrorMessage } from '../../utils/remoteRouteError';

export function ErrorBoundary() {
  const error = useRouteError();

  return (
    <RemoteErrorView
      message={getPublicRouteErrorMessage(error)}
      title="Remote control unavailable"
    />
  );
}
