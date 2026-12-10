import { isRouteErrorResponse, useRouter } from '@kasperrt/smolter/preact';
import { useSyncExternalStore } from 'preact/compat';

export function Background() {
  const router = useRouter();
  const { path = '', error } = useSyncExternalStore(
    router.subscribe,
    router.getSnapshot,
    router.getSnapshot,
  );
  const isRoom =
    (path === '/:id/*' || path === '/rooms/:id') &&
    !(isRouteErrorResponse(error) && error.status === 404);

  return (
    <div
      aria-hidden="true"
      className="bg-theme pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {!isRoom && (
        <>
          <div className="absolute -top-40 left-1/2 h-[32rem] w-[64rem] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(255,46,151,0.09),transparent_70%)] dark:bg-[radial-gradient(ellipse_at_center,rgba(255,46,151,0.14),transparent_70%)]" />
          <div className="absolute -right-32 bottom-0 h-[28rem] w-[48rem] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(0,217,255,0.06),transparent_70%)] dark:bg-[radial-gradient(ellipse_at_center,rgba(0,217,255,0.08),transparent_70%)]" />
        </>
      )}
    </div>
  );
}
