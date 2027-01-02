import { analyticsDisabled } from '@vibes/api';
import { firstSetupVariants, type Measurement } from '@vibes/models';
import { safeWrapAsync } from '@vibes/shared/wrap';

const marker = '__Host-zoff_start_seen_v1';
export const enrollmentKey = 'zoff.start.v1';

function enrolled() {
  return document.cookie
    .split(';')
    .some((part) => part.trim() === `${marker}=1`);
}

// Serialize the first *measured* setup across tabs. A prefetch, an SSR
// render or an opted-out view must never consume enrollment. Keep the
// short-lived visit ID in its own tab. Only a shared yes/no flag persists.
async function claim(visitId: string, variant: 'control' | 'shortcut') {
  if (analyticsDisabled() || !navigator.locks) return false;
  const current = `${variant}:${visitId}`;
  if (enrolled()) return sessionStorage.getItem(enrollmentKey) === current;
  return navigator.locks.request(enrollmentKey, () => {
    if (analyticsDisabled()) return false;
    if (enrolled()) return sessionStorage.getItem(enrollmentKey) === current;
    sessionStorage.setItem(enrollmentKey, current);
    // biome-ignore lint/suspicious/noDocumentCookie: set this fixed flag before releasing the cross-tab lock, including on older WebKit.
    document.cookie = `${marker}=1; Path=/; Max-Age=15552000; SameSite=Lax; Secure`;
    return enrolled();
  });
}

export async function labelSetup(snapshot: Measurement): Promise<Measurement> {
  const { page, visitId, variant } = snapshot;
  if (
    typeof document === 'undefined' ||
    page !== 'create' ||
    (variant !== 'control' && variant !== 'shortcut')
  )
    return snapshot;

  const [, first] = await safeWrapAsync(claim(visitId, variant));
  // When storage or locking is unavailable, keep the all-visits funnel
  // without treating a potentially repeated visit as a new browser.
  if (!first) return snapshot;
  return { ...snapshot, variant: firstSetupVariants[variant] };
}
