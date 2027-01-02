import { useRouteLoaderData } from '@kasperrt/smolter/preact';
import type { RootLoaderData } from './loader';

export function useAppRootData() {
  return useRouteLoaderData<RootLoaderData>('root');
}
