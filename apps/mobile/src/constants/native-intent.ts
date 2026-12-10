import { webOnlyPathSegments } from '@vibes/shared/web-paths';

export const nativeBaseUrl = 'zoff://app';
export const nativeHostname = 'app';
export const pairingTokenSearchParam = 'pair';
export const remoteIdSearchParam = 'remoteId';
export const remotePathSegment = 'remotes';
export const remotePathSegmentCount = 2;
export const roomPathSegmentCount = 1;
export const zoffHostname = 'zoff.me';
export const zoffProtocol = 'zoff:';
export const zoffWwwHostname = 'www.zoff.me';
export const webPageSearchParam = 'webPage';
export const reservedPaths = new Set<string>([
  ...webOnlyPathSegments,
  'remote',
  'remotes',
  'rooms',
]);
