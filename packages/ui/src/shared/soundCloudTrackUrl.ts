export function getSoundCloudTrackUrl(sourceId: string, providerUrl?: string) {
  if (providerUrl) return providerUrl;

  if (sourceId.startsWith('http')) return sourceId;

  const trackId = sourceId.replace(soundCloudTrackUrnPattern, '');

  return `https://api.soundcloud.com/tracks/${trackId}`;
}

const soundCloudTrackUrnPattern = /^(?:soundcloud:tracks:)+/;
