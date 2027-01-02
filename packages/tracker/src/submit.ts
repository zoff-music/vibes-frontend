import { recordMeasurement } from '@vibes/api';
import { measurementSchema } from '@vibes/models';
import { safeWrap } from '@vibes/shared/wrap';
import { safeParse } from 'valibot';

// Treat serialized snapshots as untrusted. Reject extra fields before they
// can reach the collector, including text accidentally copied from a form.
export async function submitSnapshot(value: unknown): Promise<boolean> {
  if (typeof value !== 'string') return false;
  const [error, raw] = safeWrap((): unknown => JSON.parse(value));
  if (error) return false;
  const result = safeParse(measurementSchema, raw);
  if (!result.success) return false;
  return recordMeasurement(result.output);
}
