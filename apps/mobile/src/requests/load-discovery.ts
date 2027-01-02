import { createRoomDiscoveryRequests } from '@vibes/api';
import type { Providers } from '@vibes/models';
import type { RequestArgs, RequestResult } from '@vibes/shared/requests';
import { getRequestErrorMessage, mobileApi } from '@/lib/api';
import { filterMobileProviders } from '@/lib/mobile-content';

export interface DiscoveryData {
  providers: Providers;
  warning: string;
}

const requests = createRoomDiscoveryRequests(mobileApi);

export async function loadDiscovery({
  signal,
}: RequestArgs): Promise<RequestResult<DiscoveryData>> {
  const [error, providers] = await requests.fetchProviders({ signal });

  return {
    data: {
      providers: filterMobileProviders(providers ?? []),
      warning: error
        ? await getRequestErrorMessage(
            error,
            'Some room discovery data is temporarily unavailable.',
          )
        : '',
    },
    error: '',
  };
}
