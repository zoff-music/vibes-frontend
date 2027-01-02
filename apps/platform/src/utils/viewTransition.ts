import type { RouteModule } from '@kasperrt/smolter/preact';
import { usePersistentPlayerStore } from '@vibes/shared/room-library';
import {
  immediateViewTransition,
  playerViewTransition,
} from '@vibes/ui/web/smolter';
import { shouldTransitionPage } from './viewTransitionPolicy';

export const viewTransition: NonNullable<RouteModule['viewTransition']> = (
  commit,
  previous,
  next,
) => {
  if (
    typeof navigator !== 'undefined' &&
    /ZoffDesktop/.test(navigator.userAgent)
  ) {
    immediateViewTransition(commit, previous, next);
    return;
  }

  const { enabled, activeRoomId } = usePersistentPlayerStore.getState();
  const leavingPlayer = previous.path === '/:id/*' && next.path !== '/:id/*';
  const restoringPlayer =
    previous.path !== '/:id/*' &&
    next.path === '/:id/*' &&
    next.params.id === activeRoomId;
  if (enabled && activeRoomId && (leavingPlayer || restoringPlayer)) {
    playerViewTransition(commit, previous, next);
    return;
  }

  // Smolter flushes the destination synchronously. Animate its new surface
  // in place, without freezing input for a full-document snapshot.
  immediateViewTransition(commit, previous, next);
  if (
    !previous.loaded ||
    next.leaving ||
    typeof document === 'undefined' ||
    document.visibilityState !== 'visible' ||
    !shouldTransitionPage(previous, next) ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
    return;

  const content = document.querySelector(
    next.path === '/:id/*' ? '[data-room-content]' : '#page-content main',
  );
  content?.setAttribute('data-route-enter', '');
};
