import type { Measurement } from '@vibes/models';
import { safeWrapAsync } from '@vibes/shared/wrap';
import { analyticsDisabled } from './plausible';

// Small cumulative snapshots can finish after a navigation. Never include
// application cookies, the URL of the current document, or form contents.
export async function recordMeasurement(snapshot: Measurement) {
  if (analyticsDisabled()) return false;
  const [error, response] = await safeWrapAsync(
    fetch('/api/v1/measurements', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      keepalive: true,
      body: JSON.stringify(snapshot),
    }),
  );
  return !error && response?.ok === true;
}
