import { createProvidersRequest } from '@vibes/api';
import { getRequestErrorMessage, mobileApi } from '@/lib/api';
import { filterMobileProviders } from '@/lib/mobile-content';

const getProviders = createProvidersRequest(mobileApi);

export async function loadProviders(signal: AbortSignal) {
  const [error, providers] = await getProviders({ signal });
  if (error || !providers)
    return {
      error: await getRequestErrorMessage(
        error,
        'Some room discovery data is temporarily unavailable.',
      ),
      data: null,
    };
  return { data: filterMobileProviders(providers), error: '' };
}
