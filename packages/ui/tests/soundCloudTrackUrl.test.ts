import { expect, it } from 'vitest';
import { getSoundCloudTrackUrl } from '../src/shared/soundCloudTrackUrl';

const permalink = 'https://soundcloud.com/artist/track';
const track = 'https://api.soundcloud.com/tracks/123';

it.each([
  ['soundcloud:tracks:123', permalink, permalink],
  [permalink, undefined, permalink],
  ['123', undefined, track],
  ['soundcloud:tracks:123', undefined, track],
  ['soundcloud:tracks:soundcloud:tracks:123', undefined, track],
])('resolves %s with provider URL %s', (sourceId, providerUrl, expected) => {
  expect(getSoundCloudTrackUrl(sourceId, providerUrl)).toBe(expected);
});
