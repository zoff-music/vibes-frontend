import type { ClientActionFunctionArgs } from '@kasperrt/smolter/preact';
import { recordMeasurement } from '@vibes/api';
import { measurementSchema } from '@vibes/models';
import { safeWrap, safeWrapAsync } from '@vibes/shared';
import { safeParse } from 'valibot';

export async function clientAction({ request }: ClientActionFunctionArgs) {
  const [error, form] = await safeWrapAsync(request.formData());
  const value = form?.get('snapshot');
  if (error || typeof value !== 'string')
    return { intent: 'measurement', ok: false };
  const [parseError, raw] = safeWrap((): unknown => JSON.parse(value));
  if (parseError) return { intent: 'measurement', ok: false };
  const result = safeParse(measurementSchema, raw);
  if (!result.success) return { intent: 'measurement', ok: false };
  return { intent: 'measurement', ok: await recordMeasurement(result.output) };
}
