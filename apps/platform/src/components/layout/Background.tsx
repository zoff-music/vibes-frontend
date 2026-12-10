import { isRouteErrorResponse, useRouter } from '@kasperrt/smolter/preact';
import { classNames } from '@vibes/shared';
import { useSyncExternalStore } from 'preact/compat';
import { useExperience } from '../../hooks/useExperience';
import { useHeroShowcaseStore } from '../../stores/heroShowcaseStore';

export function Background() {
  const router = useRouter();
  const { path = '', error } = useSyncExternalStore(
    router.subscribe,
    router.getSnapshot,
    router.getSnapshot,
  );
  const experience = useExperience();
  const showcase = useHeroShowcaseStore((state) => state.roomType);
  const watch = (showcase ?? experience) === 'WATCH';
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
          {/* Music leans pink, Watch leans cyan; the glow crossfades on switch. */}
          <div
            className={classNames(
              'absolute -top-40 left-1/2 h-[32rem] w-[64rem] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(255,46,151,0.09),transparent_70%)] transition-opacity duration-700 ease-out motion-reduce:transition-none dark:bg-[radial-gradient(ellipse_at_center,rgba(255,46,151,0.14),transparent_70%)]',
              watch ? 'opacity-0' : 'opacity-100',
            )}
          />
          <div
            className={classNames(
              'absolute -top-40 left-1/2 h-[32rem] w-[64rem] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(0,217,255,0.08),transparent_70%)] transition-opacity duration-700 ease-out motion-reduce:transition-none dark:bg-[radial-gradient(ellipse_at_center,rgba(0,217,255,0.12),transparent_70%)]',
              watch ? 'opacity-100' : 'opacity-0',
            )}
          />
          <div className="absolute -right-32 bottom-0 h-[28rem] w-[48rem] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(0,217,255,0.06),transparent_70%)] dark:bg-[radial-gradient(ellipse_at_center,rgba(0,217,255,0.08),transparent_70%)]" />
        </>
      )}
    </div>
  );
}
