import type { LoaderFunctionArgs } from '@kasperrt/smolter/preact';
import type { ColorScheme } from '@vibes/shared';
import { getServerApi } from '../../http.server';
import { loadEmbedRoom } from './clientLoader';

export interface EmbedOptions {
  autoplay: boolean;
  player: boolean;
  playlist: boolean;
  skip: boolean;
  vote: boolean;
  theme: ColorScheme;
}

export function loader({ request }: LoaderFunctionArgs) {
  return loadEmbedRoom(
    request,
    getServerApi(request),
    request.headers.get('cookie'),
  );
}

export type EmbedLoaderData = Awaited<ReturnType<typeof loader>>;
