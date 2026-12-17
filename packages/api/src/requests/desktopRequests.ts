import { safeWrapAsync } from '@vibes/shared/wrap';
import type { ApiResult } from '../client';
import { createApiFetchProvider } from '../fetchProvider';

export const desktopDownloadRoot = 'https://assets.zoff.me/desktop';

export interface PublishedDesktopRelease {
  version: string;
  raycast: { bundle: string; project: string | null } | null;
}

interface ReleaseFile {
  url?: unknown;
  signature?: unknown;
}

interface UpdateFeed {
  version?: unknown;
  extensions?: { raycast?: ReleaseFile; raycastImport?: ReleaseFile };
}

/** The public update feed is published after the VM verifies the release files. */
export async function getDesktopRelease(): ApiResult<PublishedDesktopRelease> {
  const Provider = createApiFetchProvider();
  const client = new Provider(desktopDownloadRoot, { credentials: 'omit' });
  const [error, response] = await client.get('latest.json', {
    signal: AbortSignal.timeout(2500),
  });
  if (error || !response)
    return [error ?? new Error('Missing desktop feed'), null];
  const [parseError, body] = await safeWrapAsync(
    response.json() as Promise<UpdateFeed>,
  );
  if (parseError) return [parseError, null];
  if (
    typeof body?.version !== 'string' ||
    !/^\d+\.\d+\.\d+$/.test(body.version)
  ) {
    return [new Error('Invalid desktop version'), null];
  }
  // Keep older installers available and never forward URLs from another host or release.
  const published = (file: ReleaseFile | undefined, name: string) => {
    const url = `${desktopDownloadRoot}/v${body.version}/${name}`;
    if (
      file?.url !== url ||
      typeof file.signature !== 'string' ||
      !file.signature.trim()
    )
      return null;
    return url;
  };
  const bundle = published(body.extensions?.raycast, 'Zoff-Raycast.rayext');
  const project = published(
    body.extensions?.raycastImport,
    'Zoff-Raycast-Import.zip',
  );
  return [
    null,
    { version: body.version, raycast: bundle ? { bundle, project } : null },
  ];
}
