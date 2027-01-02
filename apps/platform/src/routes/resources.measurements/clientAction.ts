import type { ClientActionFunctionArgs } from '@kasperrt/smolter/preact';
import { safeWrapAsync } from '@vibes/shared';
import { submitSnapshot } from '@vibes/tracker/submit';

export async function clientAction({ request }: ClientActionFunctionArgs) {
  const [error, form] = await safeWrapAsync(request.formData());
  const ok = !error && (await submitSnapshot(form?.get('snapshot')));
  return { intent: 'measurement', ok };
}
