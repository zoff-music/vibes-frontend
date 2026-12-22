import type { ClientLoaderFunctionArgs } from '@kasperrt/smolter/preact';
import { isRemoteDeviceSettings } from '../../utils/platformPaths';

export async function clientLoader({ request }: ClientLoaderFunctionArgs) {
  if (isRemoteDeviceSettings(new URL(request.url).pathname)) {
    await import('../../components/profile/ProfileSettingsModal');
  }

  return {};
}
