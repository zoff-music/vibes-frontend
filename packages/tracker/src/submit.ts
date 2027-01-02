import { recordMeasurement } from '@vibes/api';
import { measurementSchema } from '@vibes/models';
import { safeWrap } from '@vibes/shared/wrap';
import { safeParse } from 'valibot';
import { labelSetup } from './enrollment';

// Treat serialized snapshots as untrusted. Reject extra fields before they
// can reach the collector, including text accidentally copied from a form.
export async function submitSnapshot(value: unknown): Promise<boolean> {
  if (typeof value !== 'string') return false;
  const [error, raw] = safeWrap((): unknown => JSON.parse(value));
  if (error) return false;
  const result = safeParse(measurementSchema, raw);
  if (!result.success) return false;
  const snapshot = result.output;
  if (snapshot.variant === 'control' || snapshot.variant === 'shortcut') {
    return recordMeasurement(await labelSetup(snapshot));
  }
  if (snapshot.variant !== '') return false;
  return recordMeasurement(snapshot);
}
