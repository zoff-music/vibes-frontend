import type { ClientLoaderFunctionArgs } from '@kasperrt/smolter/preact';
import { getProviders } from '@vibes/api';
import { getRetainedHomeData, homeSettingsTab } from '../../utils/homePanel';
import { discoveryRoomType } from '../../utils/roomDiscovery';
import { clientLoader as loadRooms } from '../resources.rooms/clientLoader';
import type { HomeLoaderData } from './loader';

export async function clientLoader(
  args: ClientLoaderFunctionArgs,
): Promise<HomeLoaderData> {
  const { request, reason } = args;
  const url = new URL(request.url);
  const roomType = discoveryRoomType(url.searchParams);
  const openingSettings = Boolean(homeSettingsTab(url.pathname));
  if (openingSettings)
    await import('../../components/profile/ProfileSettingsModal');
  const retained = getRetainedHomeData(roomType, openingSettings);
  if (retained && (reason === 'navigation' || reason === 'prefetch'))
    return retained;
  // The room form is interactive without either optional read. Keep the
  // router's abort signal and let each section settle independently.
  const providers = getProviders({ signal: request.signal }).then(
    ([error, result]) => (error ? null : result),
  );
  const roomDiscovery = loadRooms(args);
  if (reason === 'navigation' || reason === 'prefetch') {
    return { data: { roomDiscovery, providers, stats: null } };
  }
  // A refresh should keep the current controls and results until both reads finish.
  const [rooms, sources] = await Promise.all([roomDiscovery, providers]);
  return {
    data: {
      roomDiscovery: rooms,
      providers: sources,
      stats: null,
    },
  };
}
